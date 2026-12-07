import assert from 'node:assert/strict';
import { test } from 'node:test';

import { groupTakes } from '../src/features/medications/today.ts';

test('separa atrasadas, más tarde y registradas', () => {
  const take = (date: string, hora: string, estado: 'dada' | 'pospuesta' | null = null) => ({ date, hora, estado });
  const { late, later, done } = groupTakes(
    [
      take('2026-12-07', '20:00'),
      take('2026-12-07', '08:00', 'dada'),
      take('2026-12-07', '12:00', 'pospuesta'),
      take('2026-12-06', '20:00'),
    ],
    '2026-12-07T15:00',
  );
  assert.deepEqual(late.map((t) => `${t.date} ${t.hora}`), ['2026-12-06 20:00', '2026-12-07 12:00']);
  assert.deepEqual(later.map((t) => t.hora), ['20:00']);
  assert.deepEqual(done.map((t) => t.hora), ['08:00']);
});
