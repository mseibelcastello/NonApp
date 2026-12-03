import assert from 'node:assert/strict';
import { test } from 'node:test';

import { decide } from '../src/features/sync/decide.ts';

const remote = { rev: 'r1', hash: 'h1', deviceId: 'yo' };
const synced = { rev: 'r1', hash: 'h1' };
const base = { deviceId: 'yo', localHash: 'h1', synced, remote };

test('sin datos en Drive, sube', () => assert.equal(decide({ ...base, remote: null }), 'upload'));
test('celular sin sincronizar y con datos en Drive, baja', () =>
  assert.equal(decide({ ...base, synced: null, localHash: 'vacia' }), 'download'));
test('sin cambios, no hace nada', () => assert.equal(decide(base), 'none'));
test('cambio local, sube', () => assert.equal(decide({ ...base, localHash: 'h2' }), 'upload'));
test('cambio en Drive, baja', () =>
  assert.equal(decide({ ...base, remote: { ...remote, rev: 'r2', hash: 'h2' } }), 'download'));
test('cambios en ambos, conflicto', () =>
  assert.equal(
    decide({ ...base, localHash: 'h3', remote: { ...remote, rev: 'r2', hash: 'h2' } }),
    'conflict',
  ));
test('subida que llegó pero no se registró', () =>
  assert.equal(
    decide({ ...base, localHash: 'h2', remote: { ...remote, rev: 'r2', hash: 'h2' } }),
    'adopt',
  ));
test('otro celular activo: nunca sube solo', () =>
  assert.equal(decide({ ...base, localHash: 'h2', remote: { ...remote, deviceId: 'otro' } }), 'other-device'));
