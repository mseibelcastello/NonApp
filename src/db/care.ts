import type { SQLiteDatabase } from 'expo-sqlite';

export type Care = {
  id: number;
  centro_id: number;
  tipo: string;
  /** '1,3,5'; `null` si no tiene días fijos. */
  dias_semana: string | null;
  hora: string | null;
  sesiones_autorizadas: number | null;
  observacion: string | null;
  centro: string;
  telefono: string | null;
  direccion: string | null;
  creado_en: string | null;
  /** Se cuentan las sesiones realizadas: no se guarda aparte. */
  realizadas: number;
};

export type SessionState = 'programada' | 'realizada' | 'cancelada' | 'ausente';

export type Session = {
  id: number;
  atencion_id: number;
  /** AAAA-MM-DDTHH:MM */
  fecha_hora: string;
  estado: SessionState;
  observacion: string | null;
};

const SELECT = `SELECT a.id, a.centro_id, a.creado_en, a.tipo, a.dias_semana, a.hora, a.sesiones_autorizadas, a.observacion,
    c.nombre AS centro, c.telefono, c.direccion,
    (SELECT COUNT(*) FROM sesion s WHERE s.atencion_id = a.id AND s.estado = 'realizada') AS realizadas
  FROM atencion a JOIN centro c ON c.id = a.centro_id`;

export const listCare = (db: SQLiteDatabase) => db.getAllAsync<Care>(`${SELECT} ORDER BY a.tipo`);

export const getCare = (db: SQLiteDatabase, id: number) => db.getFirstAsync<Care>(`${SELECT} WHERE a.id = ?`, [id]);

export type CareInput = Pick<
  Care,
  'centro_id' | 'tipo' | 'dias_semana' | 'hora' | 'sesiones_autorizadas' | 'observacion'
>;

/** `now` marca desde cuándo se reclaman las sesiones; cambia si cambian los días u hora. */
export async function saveCare(db: SQLiteDatabase, id: number | null, c: CareInput, now: string) {
  const fields = [c.centro_id, c.tipo, c.dias_semana, c.hora, c.sesiones_autorizadas, c.observacion];
  if (id === null) {
    await db.runAsync(
      `INSERT INTO atencion (centro_id, tipo, dias_semana, hora, sesiones_autorizadas, observacion, creado_en, anciana_dni)
       VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT dni FROM anciana LIMIT 1))`,
      [...fields, now],
    );
  } else {
    await db.runAsync(
      `UPDATE atencion SET
         creado_en = CASE WHEN dias_semana IS ? AND hora IS ? THEN creado_en ELSE ? END,
         centro_id = ?, tipo = ?, dias_semana = ?, hora = ?, sesiones_autorizadas = ?, observacion = ?
       WHERE id = ?`,
      [c.dias_semana, c.hora, now, ...fields, id],
    );
  }
}

export async function deleteCare(db: SQLiteDatabase, id: number) {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM sesion WHERE atencion_id = ?', [id]);
    await db.runAsync('DELETE FROM atencion WHERE id = ?', [id]);
  });
}

/** Del más nuevo al más viejo. */
export const listSessions = (db: SQLiteDatabase, careId: number) =>
  db.getAllAsync<Session>(
    `SELECT id, atencion_id, fecha_hora, estado, observacion FROM sesion
     WHERE atencion_id = ? ORDER BY fecha_hora DESC, id DESC`,
    [careId],
  );

export async function saveSession(db: SQLiteDatabase, id: number | null, s: Omit<Session, 'id'>) {
  const fields = [s.atencion_id, s.fecha_hora, s.estado, s.observacion];
  if (id === null) {
    await db.runAsync('INSERT INTO sesion (atencion_id, fecha_hora, estado, observacion) VALUES (?, ?, ?, ?)', fields);
  } else {
    await db.runAsync('UPDATE sesion SET atencion_id = ?, fecha_hora = ?, estado = ?, observacion = ? WHERE id = ?', [
      ...fields,
      id,
    ]);
  }
}

export const deleteSession = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM sesion WHERE id = ?', [id]);
