import type { SQLiteDatabase } from 'expo-sqlite';

import { SCHEMA_V1, SCHEMA_V2, SCHEMA_V3, SCHEMA_V4, SCHEMA_V5, SCHEMA_V6 } from './schema';

/** Cada cuenta de Google tiene su propia base. */
export const databaseNameFor = (googleId: string) => `nonapp-${googleId}.db`;

/** Cada posición lleva la base a la versión siguiente. Solo se agregan al final. */
const MIGRATIONS = [SCHEMA_V1, SCHEMA_V2, SCHEMA_V3, SCHEMA_V4, SCHEMA_V5, SCHEMA_V6];
export const LATEST_VERSION = MIGRATIONS.length;

export async function migrate(db: SQLiteDatabase) {
  // Se configuran en cada apertura y fuera de una transacción.
  // Sin modo WAL: la copia que se baja de Drive se abre en memoria, y ahí WAL no funciona.
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (let version = current; version < MIGRATIONS.length; version++) {
    // withTransactionAsync conserva la conexión, y con ella las claves foráneas.
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
