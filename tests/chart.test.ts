import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chartPoints } from '../src/features/controls/chart.ts';

const r = (day: string, valor: number, valor_secundario: number | null = null) => ({
  fecha_hora: `2026-12-${day}T08:00`, valor, valor_secundario,
});

test('ordena por fecha y respeta la distancia entre días', () => {
  const { series, min, max } = chartPoints([r('05', 70), r('01', 60), r('02', 65)], 400, 100);
  assert.deepEqual(series[0].map((p) => [p.x, p.y]), [[0, 100], [100, 50], [400, 0]]);
  assert.deepEqual([min, max], [60, 70]);
});
test('la presión tiene dos líneas en la misma escala', () => {
  const { series, min, max } = chartPoints([r('01', 120, 80), r('02', 130, 90)], 100, 50);
  assert.equal(series.length, 2);
  assert.deepEqual([min, max], [80, 130]);
});
test('un solo registro queda centrado', () => {
  const [[p]] = chartPoints([r('01', 100)], 200, 100).series;
  assert.deepEqual([p.x, p.y], [100, 50]);
});
