import { fetch } from 'expo/fetch';

import { getAccessToken, renewAccessToken } from './google-auth';

const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER_TYPE = 'application/vnd.google-apps.folder';
const FIELDS = 'id,name,createdTime,appProperties';

export type DriveFile = {
  id: string;
  name: string;
  createdTime: string;
  appProperties?: Record<string, string>;
};

export class DriveError extends Error {
  constructor(readonly status: number, detail: string) {
    super(`Drive respondió ${status}: ${detail.slice(0, 200)}`);
  }
}

type Options = { method?: string; headers?: Record<string, string>; body?: string | Uint8Array<ArrayBuffer> };

async function request(url: string, options: Options = {}) {
  const send = (token: string) =>
    fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` } });

  let token = await getAccessToken();
  let response = await send(token);
  if (response.status === 401) {
    token = await renewAccessToken(token);
    response = await send(token);
  }
  if (!response.ok) throw new DriveError(response.status, await response.text());
  return response;
}

const json = (method: string, data: unknown): Options => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});

const quote = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** Archivos de una carpeta, del más nuevo al más viejo. Con `drive.file` solo se ven los de la app. */
export async function listFiles(query: string): Promise<DriveFile[]> {
  const params = new URLSearchParams({
    q: `${query} and trashed = false`,
    fields: `files(${FIELDS})`,
    orderBy: 'createdTime desc',
    pageSize: '100',
  });
  const response = await request(`${API}?${params}`);
  return ((await response.json()) as { files: DriveFile[] }).files;
}

export const inFolder = (folderId: string) => `${quote(folderId)} in parents`;
export const named = (name: string) => `name = ${quote(name)}`;

export async function ensureFolder(name: string, parentId?: string): Promise<string> {
  const parent = parentId ? ` and ${inFolder(parentId)}` : '';
  const [found] = await listFiles(`${named(name)} and mimeType = ${quote(FOLDER_TYPE)}${parent}`);
  if (found) return found.id;
  const response = await request(
    API,
    json('POST', { name, mimeType: FOLDER_TYPE, parents: parentId ? [parentId] : undefined }),
  );
  return ((await response.json()) as DriveFile).id;
}

export async function createFile(name: string, folderId: string): Promise<string> {
  const response = await request(API, json('POST', { name, parents: [folderId] }));
  return ((await response.json()) as DriveFile).id;
}

/** El contenido y las propiedades se guardan en pasos separados: primero el contenido. */
export async function uploadContent(fileId: string, bytes: Uint8Array) {
  await request(`${UPLOAD}/${fileId}?uploadType=media`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: new Uint8Array(bytes),
  });
}

export async function setProperties(fileId: string, appProperties: Record<string, string>) {
  await request(`${API}/${fileId}`, json('PATCH', { appProperties }));
}

export async function download(fileId: string) {
  const response = await request(`${API}/${fileId}?alt=media`);
  return new Uint8Array(await response.arrayBuffer());
}

export async function copyFile(fileId: string, name: string, folderId: string) {
  await request(`${API}/${fileId}/copy`, json('POST', { name, parents: [folderId] }));
}

/** Manda a la papelera de Drive, desde donde todavía se puede recuperar. */
export async function trashFile(fileId: string) {
  await request(`${API}/${fileId}`, json('PATCH', { trashed: true }));
}
