import { CryptoDigestAlgorithm, digest, randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { exportDatabase, importDatabase } from '@/db';
import * as drive from '@/services/drive';

import { decide, type RemoteInfo } from './decide';
import { getDeviceId, loadState, saveState, type SyncState } from './state';

const FOLDER = 'NonApp';
const BACKUPS = 'Copias';
const DATABASE_FILE = 'nonapp.db';
const BACKUPS_KEPT = 14;

export type SyncResult =
  | { kind: 'ok'; syncedAt: string; replacedLocal: boolean }
  | { kind: 'conflict' }
  | { kind: 'other-device' };

/** Qué conservar cuando la persona resuelve un conflicto o cambia de celular. */
export type Resolution = 'keep-phone' | 'keep-drive';

async function hashOf(bytes: Uint8Array) {
  const hash = await digest(CryptoDigestAlgorithm.SHA256, new Uint8Array(bytes));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function findRemote() {
  const folderId = await drive.ensureFolder(FOLDER);
  const [file] = await drive.listFiles(`${drive.named(DATABASE_FILE)} and ${drive.inFolder(folderId)}`);
  const props = file?.appProperties;
  // Un archivo sin propiedades es una primera subida que quedó a medias.
  const info: RemoteInfo | null = props?.rev
    ? { rev: props.rev, hash: props.hash, deviceId: props.deviceId }
    : null;
  return { folderId, fileId: file?.id, info };
}

async function upload(folderId: string, fileId: string | undefined, bytes: Uint8Array, deviceId: string) {
  const id = fileId ?? (await drive.createFile(DATABASE_FILE, folderId));
  const info: RemoteInfo = { rev: randomUUID(), hash: await hashOf(bytes), deviceId };
  await drive.uploadContent(id, bytes);
  await drive.setProperties(id, info);
  return { id, info };
}

/** Guarda una copia aparte antes de pisar datos. */
async function keepCopy(folderId: string, label: string, bytes: Uint8Array) {
  const backups = await drive.ensureFolder(BACKUPS, folderId);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const id = await drive.createFile(`${label}-${stamp}.db`, backups);
  await drive.uploadContent(id, bytes);
}

/** Una copia por día, conservando las últimas. */
async function dailyBackup(folderId: string, fileId: string, state: SyncState) {
  const today = new Date().toISOString().slice(0, 10);
  if (state.backupDay === today) return state;
  const backups = await drive.ensureFolder(BACKUPS, folderId);
  const name = `diaria-${today}.db`;
  const files = await drive.listFiles(drive.inFolder(backups));
  const daily = files.filter((f) => f.name.startsWith('diaria-'));
  if (!daily.some((f) => f.name === name)) {
    await drive.copyFile(fileId, name, backups);
    for (const old of daily.slice(BACKUPS_KEPT - 1)) await drive.trashFile(old.id);
  }
  return { ...state, backupDay: today };
}

export async function synchronize(
  db: SQLiteDatabase,
  googleId: string,
  resolution?: Resolution,
): Promise<SyncResult> {
  const deviceId = await getDeviceId();
  const synced = await loadState(googleId);
  const local = await exportDatabase(db);
  const localHash = await hashOf(local);
  const { folderId, fileId, info } = await findRemote();

  let action = decide({ deviceId, localHash, synced, remote: info });
  if (action === 'conflict' || action === 'other-device') {
    if (!resolution) return { kind: action };
    if (resolution === 'keep-phone') {
      if (fileId) await keepCopy(folderId, 'reemplazada-drive', await drive.download(fileId));
      action = 'upload';
    } else {
      await keepCopy(folderId, 'reemplazada-celular', local);
      action = 'download';
    }
  }

  let next: SyncState;
  let currentId = fileId;
  const syncedAt = new Date().toISOString();

  if (action === 'upload') {
    const result = await upload(folderId, fileId, local, deviceId);
    currentId = result.id;
    next = { ...synced, rev: result.info.rev, hash: result.info.hash, syncedAt };
  } else if (action === 'download') {
    await importDatabase(db, await drive.download(fileId!));
    // Este celular pasa a ser el activo.
    await drive.setProperties(fileId!, { ...info!, deviceId });
    next = { ...synced, rev: info!.rev, hash: await hashOf(await exportDatabase(db)), syncedAt };
  } else {
    next = { ...synced!, rev: info!.rev, hash: localHash, syncedAt };
  }

  await saveState(googleId, next);
  // Si la copia diaria falla, los datos ya quedaron sincronizados.
  try {
    await saveState(googleId, await dailyBackup(folderId, currentId!, next));
  } catch (error) {
    console.warn('No se pudo hacer la copia diaria', error);
  }
  return { kind: 'ok', syncedAt, replacedLocal: action === 'download' };
}

export async function listBackups() {
  const folderId = await drive.ensureFolder(FOLDER);
  const backups = await drive.ensureFolder(BACKUPS, folderId);
  return drive.listFiles(drive.inFolder(backups));
}

/** Restaura una copia anterior; lo que había queda guardado como otra copia. */
export async function restoreBackup(db: SQLiteDatabase, googleId: string, backupId: string) {
  const { folderId } = await findRemote();
  const bytes = await drive.download(backupId);
  await keepCopy(folderId, 'antes-de-restaurar', await exportDatabase(db));
  await importDatabase(db, bytes);
  const result = await synchronize(db, googleId);
  // Las pantallas tienen que volver a leer aunque la sincronización solo haya subido.
  return result.kind === 'ok' ? { ...result, replacedLocal: true } : result;
}
