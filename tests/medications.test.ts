import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, test } from 'node:test';

import * as meds from '../src/db/medications.ts';
import { localDate, parseAmount, parseTimes, weekDay } from '../src/features/medications/logic.ts';

/** Imita la parte de expo-sqlite que se usa, sobre el SQLite de Node. */
function openDatabase(): any {
  const source = readFileSync(new URL('../src/db/schema.ts', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(source.slice(source.indexOf('`') + 1, source.lastIndexOf('`')));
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
  nombre: 'Enalapril', dosis_toma: 0.5, unidad: 'comp', unidades_por_caja: 30,
  stock_minimo: 5, activo: 1, observacion: null,
};
const everyDay = ['1', '2', '3', '4', '5', '6', '7'];
let db: any;
beforeEach(async () => {
  db = openDatabase();
  await meds.saveMedication(db, null, medication, { times: ['08:00', '20:00'], days: everyDay }, 10, 'n');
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
