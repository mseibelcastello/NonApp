import type { SQLiteDatabase } from 'expo-sqlite';

export type Contact = { id: number; nombre: string; vinculo: string | null; telefono: string };
export type Professional = {
  id: number;
  nombre: string;
  especialidad: string | null;
  telefono: string | null;
  establecimiento_atencion: string | null;
};

export const listContacts = (db: SQLiteDatabase) =>
  db.getAllAsync<Contact>('SELECT id, nombre, vinculo, telefono FROM contacto ORDER BY nombre');

export const listProfessionals = (db: SQLiteDatabase) =>
  db.getAllAsync<Professional>(
    'SELECT id, nombre, especialidad, telefono, establecimiento_atencion FROM profesional ORDER BY nombre',
  );

export async function saveContact(db: SQLiteDatabase, id: number | null, c: Omit<Contact, 'id'>) {
  const fields = [c.nombre, c.vinculo, c.telefono];
  if (id === null) {
    await db.runAsync(
      'INSERT INTO contacto (nombre, vinculo, telefono, anciana_dni) VALUES (?, ?, ?, (SELECT dni FROM anciana LIMIT 1))',
      fields,
    );
  } else {
    await db.runAsync('UPDATE contacto SET nombre = ?, vinculo = ?, telefono = ? WHERE id = ?', [...fields, id]);
  }
}

export async function saveProfessional(db: SQLiteDatabase, id: number | null, p: Omit<Professional, 'id'>) {
  const fields = [p.nombre, p.especialidad, p.telefono, p.establecimiento_atencion];
  if (id === null) {
    await db.runAsync(
      `INSERT INTO profesional (nombre, especialidad, telefono, establecimiento_atencion, anciana_dni)
       VALUES (?, ?, ?, ?, (SELECT dni FROM anciana LIMIT 1))`,
      fields,
    );
  } else {
    await db.runAsync(
      'UPDATE profesional SET nombre = ?, especialidad = ?, telefono = ?, establecimiento_atencion = ? WHERE id = ?',
      [...fields, id],
    );
  }
}

export const deleteContact = (db: SQLiteDatabase, id: number) =>
  db.runAsync('DELETE FROM contacto WHERE id = ?', [id]);

/** Falla si el profesional tiene turnos o atenciones. */
export const deleteProfessional = (db: SQLiteDatabase, id: number) =>
  db.runAsync('DELETE FROM profesional WHERE id = ?', [id]);
