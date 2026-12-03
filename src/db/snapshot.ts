import { backupDatabaseAsync, deserializeDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { LATEST_VERSION, migrate } from './migrate';

/** Copia consistente de toda la base. */
export const exportDatabase = (db: SQLiteDatabase) => db.serializeAsync();

/** Reemplaza la base local, validando antes la copia recibida. */
export async function importDatabase(db: SQLiteDatabase, bytes: Uint8Array) {
  const source = await deserializeDatabaseAsync(bytes);
  try {
    const check = await source.getFirstAsync<{ integrity_check: string }>('PRAGMA integrity_check');
    const version = await source.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const table = await source.getFirstAsync(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'anciana'",
    );
    if (check?.integrity_check !== 'ok' || !table) {
      throw new Error('La copia de Drive está dañada o no es de NonApp.');
    }
    if ((version?.user_version ?? 0) > LATEST_VERSION) {
      throw new Error('La copia es de una versión más nueva de NonApp. Actualizá la app.');
    }
    await backupDatabaseAsync({
      sourceDatabase: source,
      sourceDatabaseName: 'main',
      destDatabase: db,
      destDatabaseName: 'main',
    });
  } finally {
    await source.closeAsync();
  }
  await migrate(db);
}
