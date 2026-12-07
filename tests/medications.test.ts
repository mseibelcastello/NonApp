import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, test } from 'node:test';

import * as meds from '../src/db/medications.ts';
import { describeFrequency, localDate, parseAmount, parseTimes, scheduleTimes, timesEvery, toSchedule, weekDay } from '../src/features/medications/logic.ts';

/** Imita la parte de expo-sqlite que se usa, sobre el SQLite de Node. */
function openDatabase(): any {
  const source = readFileSync(new URL('../src/db/schema.ts', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const [, sql] of source.matchAll(/`([^`]*)`/g)) db.exec(sql);
  db.exec(`INSERT INTO usuario (nombre, email) VALUES ('c', 'c@x');
    INSERT INTO anciana (dni, usuario_id, nombre, fecha_nacimiento, grupo_sanguineo) VALUES (1000000, 1, 'a', '1940-01-01', '0+')`);
  return {
    async runAsync(sql: string, params: any[] = []) {
      const r = db.prepare(sql).run(...params);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    getAllAsync: async (sql: string, params: any[] = []) => db.prepare(sql).all(...params),
    getFirstAsync: async (sql: string, params: any[] = []) => db.prepare(sql).get(...params) ?? null,
    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

const medication = {
  nombre: 'Enalapril', dosis_toma: 0.5, unidad: 'comp', codigo_barras: null, unidades_por_caja: 30,
  stock_minimo: 5, activo: 1, observacion: null,
  fecha_inicio: null as string | null, fecha_fin: null, intervalo_dias: 1, hasta_terminar: 0,
};
const everyDay = ['1', '2', '3', '4', '5', '6', '7'];
let db: any;
beforeEach(async () => {
  db = openDatabase();
  await meds.saveMedication(db, null, medication, { times: ['08:00', '20:00'], days: everyDay }, 10, '2026-12-01T10:00');
});
const stock = async () => (await meds.getMedication(db, 1))!.stock_actual;
const takes = () => meds.listTakesOfDay(db, '2026-12-03', '4');
const take = (state: meds.TakeState, scheduleId = 1) => ({
  medicationId: 1, scheduleId, scheduledFor: '2026-12-03T08:00', state, amount: 0.5, note: null, now: 'n',
});

test('lectura de cantidades, horarios y días', () => {
  assert.equal(parseAmount('1/2'), 0.5);
  assert.equal(parseAmount('1,5'), 1.5);
  assert.equal(parseAmount('x'), null);
  assert.equal(parseAmount('1/0'), null);
  assert.deepEqual(parseTimes('20:30, 8'), ['08:00', '20:30']);
  assert.equal(parseTimes('25'), null);
  assert.equal(weekDay(new Date(2026, 11, 6)), '7');
  assert.equal(localDate(new Date(2026, 11, 3, 23, 59)), '2026-12-03');
});
test('crear carga el stock inicial y los horarios', async () => {
  assert.equal(await stock(), 10);
  assert.equal((await takes()).length, 2);
});
test('dar una toma descuenta una sola vez y anularla devuelve', async () => {
  await meds.recordTake(db, take('dada'));
  assert.equal(await stock(), 9.5);
  await assert.rejects(meds.recordTake(db, take('dada')), /ya está marcada/);
  assert.equal(await stock(), 9.5);
  await meds.undoTake(db, (await takes())[0].toma_id!);
  assert.equal(await stock(), 10);
});
test('posponer no descuenta y después se puede dar', async () => {
  await meds.recordTake(db, take('pospuesta'));
  assert.equal(await stock(), 10);
  await meds.recordTake(db, take('dada'));
  assert.equal(await stock(), 9.5);
  assert.equal((await takes()).length, 2);
});
test('compra y conteo', async () => {
  await meds.restock(db, 1, 30, null, 'n');
  assert.equal(await meds.countStock(db, 1, 38, null, 'n'), -2);
  assert.equal(await stock(), 38);
});
test('editar horarios conserva los que siguen', async () => {
  await meds.recordTake(db, take('dada'));
  await meds.saveMedication(db, 1, medication, { times: ['08:00'], days: everyDay }, 0, 'n');
  const list = await takes();
  assert.equal(list.length, 1);
  assert.equal(list[0].estado, 'dada');
});

test('guarda el código de la caja y lo reconoce', async () => {
  assert.equal(await meds.findByBarcode(db, '7790000000001'), null);
  await meds.saveMedication(db, 1, { ...medication, codigo_barras: '7790000000001' }, { times: [], days: [] }, 0, 'n');
  assert.equal((await meds.findByBarcode(db, '7790000000001'))?.nombre, 'Enalapril');
});

test('horarios cada tantas horas', () => {
  assert.deepEqual(timesEvery('08:30', 8), ['08:30', '16:30', '00:30']);
  assert.deepEqual(timesEvery('09:00', 24), ['09:00']);
  assert.deepEqual(parseTimes('830'), ['08:30']);
  assert.deepEqual(parseTimes('2030'), ['20:30']);
});
test('reconoce el intervalo de horarios guardados', () => {
  const every8 = toSchedule(['00:00', '08:00', '16:00']);
  assert.deepEqual([every8.mode, every8.first, every8.every], ['interval', '08:00', 8]);
  const fixed = toSchedule(['08:00', '21:00']);
  assert.equal(fixed.mode, 'fixed');
  assert.deepEqual(scheduleTimes(fixed), ['08:00', '21:00']);
  assert.deepEqual(scheduleTimes(toSchedule([])), []);
});

test('cada 48 horas aparece día por medio', async () => {
  const every48 = { ...medication, fecha_inicio: '2026-12-03', intervalo_dias: 2 };
  await meds.saveMedication(db, 1, every48, { times: ['08:00'], days: everyDay }, 0, 'n');
  assert.equal((await takes()).length, 1);
  assert.equal((await meds.listTakesOfDay(db, '2026-12-04', '5')).length, 0);
  assert.equal((await meds.listTakesOfDay(db, '2026-12-05', '6')).length, 1);
});
test('hasta terminar la caja deja de aparecer sin stock', async () => {
  await meds.saveMedication(db, 1, { ...medication, hasta_terminar: 1 }, { times: ['08:00'], days: everyDay }, 0, 'n');
  await meds.countStock(db, 1, 0, null, 'n');
  assert.equal((await takes()).length, 0);
});
test('lista con los datos para los avisos', async () => {
  const [m] = await meds.listMedicationsWithPlan(db, '2026-12-03');
  assert.deepEqual([m.tomas_por_dia, m.registradas], [2, 0]);
});

test('reclama solo lo posterior a la carga y hasta que se registra', async () => {
  const dates = [{ date: '2026-12-01', day: '2' }, { date: '2026-11-30', day: '1' }];
  const pending = () => meds.listPendingTakes(db, dates);
  assert.deepEqual((await pending()).map((t) => t.hora), ['20:00']);
  await meds.recordTake(db, { ...take('omitida', 2), scheduledFor: '2026-12-01T20:00', reason: 'Olvidada' });
  assert.equal((await pending()).length, 0);
});

test('describe la frecuencia', () => {
  const all = '1,2,3,4,5,6,7';
  assert.equal(describeFrequency(['00:00', '08:00', '16:00'], 1, all), 'cada 8 horas');
  assert.equal(describeFrequency(['08:00'], 2, all), 'cada 48 horas');
  assert.equal(describeFrequency(['08:00', '21:00'], 1, all), '2 veces por día');
  assert.equal(describeFrequency(['08:00'], 1, '1,3'), 'cada 24 horas (Lu, Mi)');
  assert.equal(describeFrequency([], 1, null), 'sin horarios');
});

test('intervalo escrito a mano', () => {
  const every48 = toSchedule(['08:00'], 2);
  assert.equal(every48.custom, '48');
  assert.deepEqual(scheduleTimes({ ...every48, first: '9' }), ['09:00']);
  const every3 = toSchedule(['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00']);
  assert.equal(every3.custom, '3');
  assert.equal(describeFrequency(['08:00'], 3, '1,2,3,4,5,6,7'), 'cada 72 horas');
});
