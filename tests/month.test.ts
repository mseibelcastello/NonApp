import assert from 'node:assert/strict';
import { test } from 'node:test';

import { monthWeeks } from '../src/components/molecules/month.ts';

test('diciembre de 2026 empieza en martes y tiene 31 días', () => {
  const weeks = monthWeeks(2026, 11);
  assert.deepEqual(weeks[0], [null, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(weeks.at(-1), [28, 29, 30, 31, null, null, null]);
});
test('febrero bisiesto', () => assert.equal(monthWeeks(2028, 1).flat().filter(Boolean).length, 29));
