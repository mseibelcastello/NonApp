import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, stockStatus, type StockInfo } from '../src/features/medications/treatment.ts';

const course: StockInfo = {
  stock_actual: 6, stock_minimo: 10, dosis_toma: 1, fecha_inicio: '2026-12-07', fecha_fin: '2026-12-09',
  intervalo_dias: 1, hasta_terminar: 0, tomas_por_dia: 2, dias_semana: '1,2,3,4,5,6,7', registradas: 0,
};
const today = '2026-12-07';

test('suma días cruzando el mes', () => assert.equal(addDays('2026-12-31', 1), '2027-01-01'));
test('un tratamiento que alcanza no avisa', () => assert.equal(stockStatus(course, today), null));
test('avisa cuánto falta y descuenta lo ya registrado', () => {
  assert.deepEqual(stockStatus({ ...course, stock_actual: 4 }, today), { kind: 'short', missing: 2 });
  assert.equal(stockStatus({ ...course, stock_actual: 4, registradas: 2 }, today), null);
});
test('cada 48 horas cuenta un día por medio', () =>
  assert.equal(stockStatus({ ...course, stock_actual: 4, intervalo_dias: 2 }, today), null));
test('terminado por fecha o por caja', () => {
  assert.deepEqual(stockStatus(course, '2026-12-10'), { kind: 'finished' });
  assert.deepEqual(stockStatus({ ...course, hasta_terminar: 1, stock_actual: 0 }, today), { kind: 'finished' });
  assert.equal(stockStatus({ ...course, hasta_terminar: 1, stock_actual: 1 }, today), null);
});
test('sin fin avisa al llegar al mínimo', () =>
  assert.deepEqual(stockStatus({ ...course, fecha_fin: null }, today), { kind: 'low' }));
