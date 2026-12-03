/** Reglas de sincronización, sin dependencias para poder probarlas solas. */

export type RemoteInfo = { rev: string; hash: string; deviceId: string };
export type SyncedInfo = { rev: string; hash: string };

export type Action =
  | 'upload'
  | 'download'
  | 'none'
  /** La subida anterior llegó pero no se registró. */
  | 'adopt'
  /** Cambiaron el celular y Drive. */
  | 'conflict'
  /** Otro celular pasó a ser el activo. */
  | 'other-device';

export function decide(input: {
  deviceId: string;
  localHash: string;
  /** `null` si este celular nunca sincronizó esta cuenta. */
  synced: SyncedInfo | null;
  remote: RemoteInfo | null;
}): Action {
  const { deviceId, localHash, synced, remote } = input;
  if (!remote) return 'upload';
  if (!synced) return 'download';
  if (remote.deviceId !== deviceId) return 'other-device';

  const remoteChanged = remote.rev !== synced.rev;
  const localChanged = localHash !== synced.hash;
  if (remoteChanged && remote.hash === localHash) return 'adopt';
  if (remoteChanged) return localChanged ? 'conflict' : 'download';
  return localChanged ? 'upload' : 'none';
}
