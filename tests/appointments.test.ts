import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import * as db_ from '../src/db/appointments.ts';
import { formatDay, groupAppointments } from '../src/features/appointments/logic.ts';

test('agrupa y escribe el día', () => {
  const a = (fecha_hora: string, estado: 'pendiente' | 'realizado' = 'pendiente') => ({ fecha_hora, estado });
  const groups = groupAppointments(
    [a('2026-12-09T10:00'), a('2026-12-01T10:00'), a('2026-12-02T10:00', 'realizado')],
    '2026-12-07T12:00',
  );
  assert.deepEqual([groups.unresolved.length, groups.upcoming.length, groups.past.length], [1, 1, 1]);
  assert.equal(formatDay('2026-12-07T08:00'), 'Lunes 07/12/2026');
});

test('agenda, registra el resultado y reprograma', async () => {
  const raw = new DatabaseSync(':memory:');
  const source = readFileSync(new URL('../src/db/schema.ts', import.meta.url), 'utf8');
  for (const [, sql] of source.matchAll(/`([^`]*)`/g)) raw.exec(sql);
  raw.exec(`INSERT INTO usuario (nombre, email) VALUES ('c', 'c@x');
    INSERT INTO anciana (dni, usuario_id, nombre, fecha_nacimiento, grupo_sanguineo) VALUES (1000000, 1, 'a', '1940-01-01', '0+');
    INSERT INTO profesional (nombre, anciana_dni, establecimiento_atencion) VALUES ('Dra. X', 1000000, 'Sanatorio')`);
  const db: any = {
    runAsync: async (sql: string, p: any[] = []) => raw.prepare(sql).run(...p),
    getFirstAsync: async (sql: string, p: any[] = []) => raw.prepare(sql).get(...p) ?? null,
  };
  const input = { profesional_id: 1, fecha_hora: '2026-12-10T09:00', observacion: null };
  await db_.saveAppointment(db, null, input);
  await db_.setAppointmentState(db, 1, 'realizado', 'Todo bien');
  let saved = (await db_.getAppointment(db, 1))!;
  assert.deepEqual([saved.estado, saved.resultado, saved.lugar], ['realizado', 'Todo bien', 'Sanatorio']);
  await db_.saveAppointment(db, 1, { ...input, fecha_hora: '2026-12-20T09:00' });
  saved = (await db_.getAppointment(db, 1))!;
  assert.deepEqual([saved.estado, saved.fecha_hora], ['pendiente', '2026-12-20T09:00']);
});
