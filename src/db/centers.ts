import type { SQLiteDatabase } from 'expo-sqlite';

export type Center = { id: number; nombre: string; direccion: string | null; telefono: string | null };

export const listCenters = (db: SQLiteDatabase) =>
  db.getAllAsync<Center>('SELECT id, nombre, direccion, telefono FROM centro ORDER BY nombre');

export async function saveCenter(db: SQLiteDatabase, id: number | null, c: Omit<Center, 'id'>) {
  const fields = [c.nombre, c.direccion, c.telefono];
  if (id === null) {
    await db.runAsync(
      'INSERT INTO centro (nombre, direccion, telefono, anciana_dni) VALUES (?, ?, ?, (SELECT dni FROM anciana LIMIT 1))',
      fields,
    );
  } else {
    await db.runAsync('UPDATE centro SET nombre = ?, direccion = ?, telefono = ? WHERE id = ?', [...fields, id]);
  }
}

/** Falla si el centro tiene atenciones. */
export const deleteCenter = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM centro WHERE id = ?', [id]);
