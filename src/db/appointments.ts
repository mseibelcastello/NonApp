import type { SQLiteDatabase } from 'expo-sqlite';

export type AppointmentState = 'pendiente' | 'realizado' | 'cancelado';

export type Appointment = {
  id: number;
  profesional_id: number;
  /** AAAA-MM-DDTHH:MM */
  fecha_hora: string;
  estado: AppointmentState;
  resultado: string | null;
  observacion: string | null;
  profesional: string;
  especialidad: string | null;
  telefono: string | null;
  /** El lugar es el establecimiento donde atiende el profesional. */
  lugar: string | null;
};

const SELECT = `SELECT t.id, t.profesional_id, t.fecha_hora, t.estado, t.resultado, t.observacion,
    p.nombre AS profesional, p.especialidad, p.telefono, p.establecimiento_atencion AS lugar
  FROM turno t JOIN profesional p ON p.id = t.profesional_id`;

export const listAppointments = (db: SQLiteDatabase) =>
  db.getAllAsync<Appointment>(`${SELECT} ORDER BY t.fecha_hora`);

export const getAppointment = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Appointment>(`${SELECT} WHERE t.id = ?`, [id]);

export type AppointmentInput = Pick<Appointment, 'profesional_id' | 'fecha_hora' | 'observacion'>;

/** Al cambiarlo vuelve a quedar pendiente: sirve para reprogramar uno cancelado. */
export async function saveAppointment(db: SQLiteDatabase, id: number | null, a: AppointmentInput) {
  const fields = [a.profesional_id, a.fecha_hora, a.observacion];
  if (id === null) {
    await db.runAsync(
      `INSERT INTO turno (profesional_id, fecha_hora, observacion, anciana_dni)
       VALUES (?, ?, ?, (SELECT dni FROM anciana LIMIT 1))`,
      fields,
    );
  } else {
    await db.runAsync(
      `UPDATE turno SET profesional_id = ?, fecha_hora = ?, observacion = ?, estado = 'pendiente' WHERE id = ?`,
      [...fields, id],
    );
  }
}

export const setAppointmentState = (
  db: SQLiteDatabase,
  id: number,
  state: AppointmentState,
  result: string | null = null,
) => db.runAsync('UPDATE turno SET estado = ?, resultado = ? WHERE id = ?', [state, result, id]);
