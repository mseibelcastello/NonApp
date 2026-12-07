import type { SQLiteDatabase } from 'expo-sqlite';

export type Medication = {
  id: number;
  nombre: string;
  dosis_toma: number;
  unidad: string;
  codigo_barras: string | null;
  unidades_por_caja: number | null;
  stock_actual: number;
  stock_minimo: number;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  /** 1 = todos los días, 2 = cada 48 horas. */
  intervalo_dias: number;
  hasta_terminar: number;
  activo: number;
  observacion: string | null;
};

export type MedicationInput = Pick<
  Medication,
  'nombre' | 'dosis_toma' | 'unidad' | 'codigo_barras' | 'unidades_por_caja' | 'stock_minimo' | 'activo' | 'observacion'
  | 'fecha_inicio' | 'fecha_fin' | 'intervalo_dias' | 'hasta_terminar'
>;

export type TakeState = 'dada' | 'pospuesta' | 'omitida' | 'exceso';

export type ScheduledTake = {
  horario_id: number;
  medicamento_id: number;
  nombre: string;
  dosis_toma: number;
  unidad: string;
  hora: string;
  toma_id: number | null;
  estado: TakeState | null;
  motivo: string | null;
  creado_en: string | null;
};

const COLUMNS = `id, nombre, dosis_toma, unidad, codigo_barras, unidades_por_caja, stock_actual,
  stock_minimo, fecha_inicio, fecha_fin, intervalo_dias, hasta_terminar, activo, observacion`;

export const listMedications = (db: SQLiteDatabase) =>
  db.getAllAsync<Medication>(`SELECT ${COLUMNS} FROM medicamento ORDER BY activo DESC, nombre`);

/** Medicamentos con lo necesario para calcular los avisos (`today` AAAA-MM-DD). */
export const listMedicationsWithPlan = (db: SQLiteDatabase, today: string) =>
  db.getAllAsync<
    Medication & { tomas_por_dia: number; dias_semana: string | null; registradas: number; horas: string | null }
  >(
    `SELECT ${COLUMNS},
       (SELECT COUNT(*) FROM horario h WHERE h.medicamento_id = m.id) AS tomas_por_dia,
       (SELECT dias_semana FROM horario h WHERE h.medicamento_id = m.id LIMIT 1) AS dias_semana,
       (SELECT COUNT(*) FROM toma t WHERE t.medicamento_id = m.id AND t.programada_para >= ?
          AND t.estado IN ('dada','omitida')) AS registradas,
       (SELECT group_concat(hora, ' · ') FROM
          (SELECT hora FROM horario h WHERE h.medicamento_id = m.id ORDER BY hora)) AS horas
     FROM medicamento m ORDER BY activo DESC, nombre`,
    [today],
  );

export const getMedication = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Medication>(`SELECT ${COLUMNS} FROM medicamento WHERE id = ?`, [id]);

export const listSchedules = (db: SQLiteDatabase, medicationId: number) =>
  db.getAllAsync<{ id: number; hora: string; dias_semana: string }>(
    'SELECT id, hora, dias_semana FROM horario WHERE medicamento_id = ? ORDER BY hora',
    [medicationId],
  );

const addMovement = (
  db: SQLiteDatabase,
  medicationId: number,
  type: 'reposicion' | 'consumo' | 'ajuste',
  amount: number,
  now: string,
  note: string | null = null,
  takeId: number | null = null,
) =>
  db.runAsync(
    `INSERT INTO movimiento_stock (medicamento_id, toma_id, tipo, cantidad, fecha, observacion)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [medicationId, takeId, type, amount, now, note],
  );

export const findByBarcode = (db: SQLiteDatabase, code: string) =>
  db.getFirstAsync<Medication>(`SELECT ${COLUMNS} FROM medicamento WHERE codigo_barras = ?`, [code]);

/** El stock inicial solo se usa al crear: después cambia con movimientos. */
export async function saveMedication(
  db: SQLiteDatabase,
  id: number | null,
  m: MedicationInput,
  schedule: { times: string[]; days: string[] },
  initialStock: number,
  now: string,
) {
  const fields = [
    m.nombre,
    m.dosis_toma,
    m.unidad,
    m.codigo_barras,
    m.unidades_por_caja,
    m.stock_minimo,
    m.activo,
    m.observacion,
    m.fecha_inicio,
    m.fecha_fin,
    m.intervalo_dias,
    m.hasta_terminar,
  ];
  await db.withTransactionAsync(async () => {
    let medicationId = id;
    // Si cambia el calendario, los horarios vuelven a regir desde ahora.
    const previous = id === null ? null : await getMedication(db, id);
    const restarted =
      !!previous &&
      (previous.activo !== m.activo ||
        previous.intervalo_dias !== m.intervalo_dias ||
        (m.intervalo_dias > 1 && previous.fecha_inicio !== m.fecha_inicio));
    if (medicationId === null) {
      const result = await db.runAsync(
        `INSERT INTO medicamento (nombre, dosis_toma, unidad, codigo_barras, unidades_por_caja, stock_minimo,
           activo, observacion, fecha_inicio, fecha_fin, intervalo_dias, hasta_terminar, anciana_dni)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT dni FROM anciana LIMIT 1))`,
        fields,
      );
      medicationId = result.lastInsertRowId;
      if (initialStock > 0) await addMovement(db, medicationId, 'reposicion', initialStock, now, 'Stock inicial');
    } else {
      await db.runAsync(
        `UPDATE medicamento SET nombre = ?, dosis_toma = ?, unidad = ?, codigo_barras = ?, unidades_por_caja = ?,
           stock_minimo = ?, activo = ?, observacion = ?,
           fecha_inicio = ?, fecha_fin = ?, intervalo_dias = ?, hasta_terminar = ? WHERE id = ?`,
        [...fields, medicationId],
      );
    }

    // Se conservan los horarios que siguen, para no desvincular las tomas ya registradas.
    const current = await listSchedules(db, medicationId);
    const days = [...schedule.days].sort().join(',');
    for (const old of current) {
      if (!schedule.times.includes(old.hora)) await db.runAsync('DELETE FROM horario WHERE id = ?', [old.id]);
    }
    for (const time of schedule.times) {
      const old = current.find((s) => s.hora === time);
      if (!old) {
        await db.runAsync('INSERT INTO horario (medicamento_id, hora, dias_semana, creado_en) VALUES (?, ?, ?, ?)', [
          medicationId,
          time,
          days,
          now,
        ]);
        continue;
      }
      if (restarted || old.dias_semana !== days) {
        await db.runAsync('UPDATE horario SET dias_semana = ?, creado_en = ? WHERE id = ?', [days, now, old.id]);
      }
    }
  });
}

/** Tomas programadas para un día (`date` AAAA-MM-DD, `day` 1 a 7) con lo ya registrado. */
export const listTakesOfDay = (db: SQLiteDatabase, date: string, day: string) =>
  db.getAllAsync<ScheduledTake>(
    `SELECT h.id AS horario_id, m.id AS medicamento_id, m.nombre, m.dosis_toma, m.unidad, h.hora,
            t.id AS toma_id, t.estado, t.motivo, h.creado_en
     FROM horario h
     JOIN medicamento m ON m.id = h.medicamento_id
     LEFT JOIN toma t ON t.horario_id = h.id AND t.programada_para = ? || 'T' || h.hora
     WHERE m.activo = 1
       AND instr(h.dias_semana, ?) > 0
       AND (m.fecha_inicio IS NULL OR m.fecha_inicio <= ?)
       AND (m.fecha_fin IS NULL OR m.fecha_fin >= ?)
       AND (m.intervalo_dias = 1
            OR CAST(julianday(?) - julianday(m.fecha_inicio) AS INTEGER) % m.intervalo_dias = 0)
       AND (m.hasta_terminar = 0 OR m.stock_actual > 0 OR t.id IS NOT NULL)
     ORDER BY h.hora, m.nombre`,
    [date, day, date, date, date],
  );

/** Tomas de días anteriores que quedaron sin dar ni omitir. */
export async function listPendingTakes(db: SQLiteDatabase, dates: { date: string; day: string }[]) {
  const pending: (ScheduledTake & { date: string })[] = [];
  for (const { date, day } of dates) {
    for (const take of await listTakesOfDay(db, date, day)) {
      const open = take.estado === null || take.estado === 'pospuesta';
      // Lo anterior a la carga del horario no se reclama.
      if (open && take.creado_en && `${date}T${take.hora}` >= take.creado_en) pending.push({ ...take, date });
    }
  }
  return pending;
}

/** Registra una toma y, si se dio, descuenta el stock. */
export async function recordTake(
  db: SQLiteDatabase,
  take: {
    medicationId: number;
    scheduleId: number | null;
    scheduledFor: string | null;
    state: TakeState;
    amount: number;
    /** Por qué no se dio. */
    reason?: string | null;
    note: string | null;
    now: string;
  },
) {
  const consumes = take.state === 'dada' || take.state === 'exceso';
  await db.withTransactionAsync(async () => {
    if (take.scheduleId !== null) {
      const previous = await db.getFirstAsync<{ id: number; estado: TakeState }>(
        'SELECT id, estado FROM toma WHERE horario_id = ? AND programada_para = ?',
        [take.scheduleId, take.scheduledFor],
      );
      if (previous?.estado === 'dada') throw new Error('Esa toma ya está marcada como dada.');
      if (previous) await db.runAsync('DELETE FROM toma WHERE id = ?', [previous.id]);
    }
    const result = await db.runAsync(
      `INSERT INTO toma (medicamento_id, horario_id, programada_para, registrada_en, estado, cantidad, motivo, observacion)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        take.medicationId,
        take.scheduleId,
        take.scheduledFor,
        take.now,
        take.state,
        consumes ? take.amount : 0,
        take.reason ?? null,
        take.note,
      ],
    );
    if (consumes) {
      await addMovement(db, take.medicationId, 'consumo', -take.amount, take.now, null, result.lastInsertRowId);
    }
  });
}

/** Anula un registro. El movimiento se borra primero para que el stock vuelva. */
export async function undoTake(db: SQLiteDatabase, takeId: number) {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM movimiento_stock WHERE toma_id = ?', [takeId]);
    await db.runAsync('DELETE FROM toma WHERE id = ?', [takeId]);
  });
}

export const restock = (db: SQLiteDatabase, medicationId: number, amount: number, note: string | null, now: string) =>
  addMovement(db, medicationId, 'reposicion', amount, now, note);

/** Ajusta el stock a lo contado y devuelve la diferencia. */
export async function countStock(
  db: SQLiteDatabase,
  medicationId: number,
  counted: number,
  note: string | null,
  now: string,
) {
  const medication = await getMedication(db, medicationId);
  const difference = counted - (medication?.stock_actual ?? 0);
  if (difference !== 0) await addMovement(db, medicationId, 'ajuste', difference, now, note);
  return difference;
}
