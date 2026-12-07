import assert from 'node:assert/strict';
import { test } from 'node:test';

import { doneSlots, formatValue, formatWhen, readControl } from '../src/features/controls/logic.ts';

const empty = { value: '', second: '', pulse: '' };

test('presión con y sin pulsaciones', () => {
  assert.deepEqual(readControl('presion', { value: '120', second: '80', pulse: '72' }), {
    valor: 120, valor_secundario: 80, pulso: 72,
  });
  assert.deepEqual(readControl('presion', { value: '120', second: '80', pulse: '' }), {
    valor: 120, valor_secundario: 80, pulso: null,
  });
});
test('rechaza errores de tipeo', () => {
  assert.equal(typeof readControl('presion', { value: '1200', second: '80', pulse: '' }), 'string');
  assert.equal(typeof readControl('presion', { value: '80', second: '120', pulse: '' }), 'string');
  assert.equal(typeof readControl('glucosa', empty), 'string');
});
test('peso con coma y formato', () => {
  assert.deepEqual(readControl('peso', { ...empty, value: '63,5' }), {
    valor: 63.5, valor_secundario: null, pulso: null,
  });
  assert.equal(formatValue({ valor: 63.5, valor_secundario: null }), '63,5');
  assert.equal(formatValue({ valor: 120, valor_secundario: 80 }), '120/80');
  assert.equal(formatWhen('2026-12-07T08:30'), '07/12 08:30');
});
test('acepta la presión en corto', () => {
  assert.deepEqual(readControl('presion', { value: '12,5', second: '8', pulse: '' }), {
    valor: 125, valor_secundario: 80, pulso: null,
  });
});
test('un registro cumple el horario más cercano', () => {
  assert.deepEqual([...doneSlots(['08:00', '20:00'], ['07:30', '08:10'])], ['08:00']);
  assert.deepEqual([...doneSlots(['08:00', '20:00'], ['19:00'])], ['20:00']);
  assert.equal(doneSlots([], ['10:00']).size, 0);
});
