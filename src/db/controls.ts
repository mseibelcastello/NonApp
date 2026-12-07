import type { SQLiteDatabase } from 'expo-sqlite';

export type ControlType = 'presion' | 'glucosa' | 'peso';

export type Control = {
  id: number;
  tipo: ControlType;
  /** AAAA-MM-DDTHH:MM */
  fecha_hora: string;
  valor: number;
  valor_secundario: number | null;
  pulso: number | null;
  unidad: string;
  observacion: string | null;
};

export type ControlInput = Omit<Control, 'id'>;

const COLUMNS = 'id, tipo, fecha_hora, valor, valor_secundario, pulso, unidad, observacion';

/** Del más nuevo al más viejo. */
export const listControls = (db: SQLiteDatabase, type: ControlType) =>
  db.getAllAsync<Control>(`SELECT ${COLUMNS} FROM control WHERE tipo = ? ORDER BY fecha_hora DESC, id DESC`, [type]);

export const getControl = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Control>(`SELECT ${COLUMNS} FROM control WHERE id = ?`, [id]);

export async function saveControl(db: SQLiteDatabase, id: number | null, c: ControlInput) {
  const fields = [c.tipo, c.fecha_hora, c.valor, c.valor_secundario, c.pulso, c.unidad, c.observacion];
  if (id === null) {
    await db.runAsync(
      `INSERT INTO control (tipo, fecha_hora, valor, valor_secundario, pulso, unidad, observacion, anciana_dni)
       VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT dni FROM anciana LIMIT 1))`,
      fields,
    );
  } else {
    await db.runAsync(
      `UPDATE control SET tipo = ?, fecha_hora = ?, valor = ?, valor_secundario = ?, pulso = ?, unidad = ?,
         observacion = ? WHERE id = ?`,
      [...fields, id],
    );
  }
}

export const deleteControl = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM control WHERE id = ?', [id]);

export type ControlPlan = { tipo: ControlType; hora: string; dias_semana: string };

export const listControlPlan = (db: SQLiteDatabase) =>
  db.getAllAsync<ControlPlan>('SELECT tipo, hora, dias_semana FROM control_programado ORDER BY tipo, hora');

/** Reemplaza los horarios de un tipo de control. Sin horas, queda sin programar. */
export async function saveControlPlan(db: SQLiteDatabase, type: ControlType, times: string[], days: string[]) {
  const weekDays = [...days].sort().join(',');
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM control_programado WHERE tipo = ?', [type]);
    for (const time of times) {
      await db.runAsync(
        `INSERT INTO control_programado (tipo, hora, dias_semana, anciana_dni)
         VALUES (?, ?, ?, (SELECT dni FROM anciana LIMIT 1))`,
        [type, time, weekDays],
      );
    }
  });
}
