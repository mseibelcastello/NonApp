import { randomUUID } from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';

import type { SyncedInfo } from './decide';

/** Se guarda fuera de la base, para que no viaje en las copias. */
export type SyncState = SyncedInfo & { syncedAt: string; backupDay?: string };

const key = (googleId: string) => `sync:${googleId}`;

export async function getDeviceId() {
  const stored = await Storage.getItem('deviceId');
  if (stored) return stored;
  const id = randomUUID();
  await Storage.setItem('deviceId', id);
  return id;
}

export async function loadState(googleId: string): Promise<SyncState | null> {
  const stored = await Storage.getItem(key(googleId));
  return stored ? (JSON.parse(stored) as SyncState) : null;
}

export const saveState = (googleId: string, state: SyncState) =>
  Storage.setItem(key(googleId), JSON.stringify(state));
