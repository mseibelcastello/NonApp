import type { SQLiteDatabase } from 'expo-sqlite';

import type { Elder } from '@/features/elder/form';

/** Hay una sola ficha por cuenta. */
export const getElder = (db: SQLiteDatabase) =>
  db.getFirstAsync<Elder>(
    `SELECT dni, nombre, fecha_nacimiento, grupo_sanguineo, alergias, obra_social, establecimiento_salud
     FROM anciana LIMIT 1`,
  );

/** `previousDni` es `null` al crear. Si el DNI cambia, se propaga a las demás tablas. */
export async function saveElder(
  db: SQLiteDatabase,
  elder: Elder,
  previousDni: number | null,
  userEmail: string,
) {
  const fields = [
    elder.dni,
    elder.nombre,
    elder.fecha_nacimiento,
    elder.grupo_sanguineo,
    elder.alergias,
    elder.obra_social,
    elder.establecimiento_salud,
  ];
  if (previousDni === null) {
    await db.runAsync(
      `INSERT INTO anciana (dni, nombre, fecha_nacimiento, grupo_sanguineo, alergias, obra_social,
         establecimiento_salud, usuario_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT id FROM usuario WHERE email = ?))`,
      [...fields, userEmail],
    );
  } else {
    await db.runAsync(
      `UPDATE anciana SET dni = ?, nombre = ?, fecha_nacimiento = ?, grupo_sanguineo = ?,
         alergias = ?, obra_social = ?, establecimiento_salud = ?
       WHERE dni = ?`,
      [...fields, previousDni],
    );
  }
}
