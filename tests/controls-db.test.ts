import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import * as controls from '../src/db/controls.ts';

test('guarda, edita y borra un control sobre el esquema migrado', async () => {
  const raw = new DatabaseSync(':memory:');
  const source = readFileSync(new URL('../src/db/schema.ts', import.meta.url), 'utf8');
  for (const [, sql] of source.matchAll(/`([^`]*)`/g)) raw.exec(sql);
  raw.exec(`INSERT INTO usuario (nombre, email) VALUES ('c', 'c@x');
    INSERT INTO anciana (dni, usuario_id, nombre, fecha_nacimiento, grupo_sanguineo) VALUES (1000000, 1, 'a', '1940-01-01', '0+')`);
  const db: any = {
    runAsync: async (sql: string, p: any[] = []) => raw.prepare(sql).run(...p),
    getAllAsync: async (sql: string, p: any[] = []) => raw.prepare(sql).all(...p),
  };
  const input = {
    tipo: 'presion' as const, fecha_hora: '2026-12-07T08:00', valor: 120, valor_secundario: 80,
    pulso: 72, unidad: 'mmHg', observacion: null,
  };
  await controls.saveControl(db, null, input);
  await controls.saveControl(db, 1, { ...input, pulso: 70, observacion: 'en reposo' });
  const [saved] = await controls.listControls(db, 'presion');
  assert.deepEqual([saved.pulso, saved.observacion], [70, 'en reposo']);
  await controls.deleteControl(db, 1);
  assert.equal((await controls.listControls(db, 'presion')).length, 0);
});
