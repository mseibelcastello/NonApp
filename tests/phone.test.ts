import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatLandline, formatPhone, normalizeLandline, normalizePhone } from '../src/features/contacts/phone.ts';

const expected = '5493764123456';

test('agrega 549 a un número local, con o sin 0, espacios y guiones', () => {
  for (const input of ['3764123456', '03764 12-3456', '+54 9 3764123456', '5493764123456', '+54 3764123456']) {
    assert.equal(normalizePhone(input), expected, input);
  }
});
test('solo el prefijo cuenta como vacío', () => {
  assert.equal(normalizePhone('+54 9 '), '');
  assert.equal(normalizePhone(''), '');
});
test('rechaza números incompletos o con el 15', () => {
  assert.equal(normalizePhone('+54 9 412345'), null);
  assert.equal(normalizePhone('+54 9 376415123456'), null);
});
test('respeta otros países', () => assert.equal(normalizePhone('+595 981 123456'), '595981123456'));
test('formato para editar', () => {
  assert.equal(formatPhone(expected), '+54 9 3764123456');
  assert.equal(formatPhone('3764123456'), '+54 9 3764123456');
  assert.equal(formatPhone('595981123456'), '+595981123456');
  assert.equal(formatPhone(null), '+54 9 ');
});
test('fijos: agrega 54 sin 9', () => {
  assert.equal(normalizeLandline('0264 4123456'), '542644123456');
  assert.equal(normalizeLandline('+54 2644123456'), '542644123456');
  assert.equal(normalizeLandline('+54 9 2644123456'), '5492644123456');
  assert.equal(normalizeLandline('+54 '), '');
  assert.equal(normalizeLandline('+54 41234'), null);
  assert.equal(formatLandline('2644123456'), '+54 2644123456');
});
