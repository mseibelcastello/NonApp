import assert from 'node:assert/strict';
import { test } from 'node:test';

import { age } from '../src/features/elder/age.ts';

test('cuenta el cumpleaños recién cuando llega', () => {
  assert.equal(age('1940-12-08', new Date(2026, 11, 7)), 85);
  assert.equal(age('1940-12-07', new Date(2026, 11, 7)), 86);
});
