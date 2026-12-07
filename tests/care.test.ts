import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import * as care from '../src/db/care.ts';
import { expectedSessions, progress } from '../src/features/care/logic.ts';

test('avance de las sesiones', () => {
  assert.deepEqual(progress(3, 10), { count: '3 de 10', note: 'Quedan 7 sesiones' });
  assert.equal(progress(10, 10).note, 'Se completaron');
  assert.equal(progress(11, 10).note, '1 de más');
  assert.deepEqual(progress(1, null), { count: '1', note: 'sesión hecha' });
});

test('cuenta solo las sesiones realizadas y borra todo junto', async () => {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON');
  const source = readFileSync(new URL('../src/db/schema.ts', import.meta.url), 'utf8');
  for (const [, sql] of source.matchAll(/`([^`]*)`/g)) raw.exec(sql);
  raw.exec(`INSERT INTO usuario (nombre, email) VALUES ('c', 'c@x');
    INSERT INTO anciana (dni, usuario_id, nombre, fecha_nacimiento, grupo_sanguineo) VALUES (1000000, 1, 'a', '1940-01-01', '0+');
    INSERT INTO centro (nombre, anciana_dni) VALUES ('Centro X', 1000000)`);
  const db: any = {
    runAsync: async (sql: string, p: any[] = []) => raw.prepare(sql).run(...p),
    getFirstAsync: async (sql: string, p: any[] = []) => raw.prepare(sql).get(...p) ?? null,
    getAllAsync: async (sql: string, p: any[] = []) => raw.prepare(sql).all(...p),
    withTransactionAsync: async (run: () => Promise<void>) => run(),
  };
  await care.saveCare(db, null, {
    centro_id: 1, tipo: 'Kinesiología', dias_semana: '1,3', hora: '10:00',
    sesiones_autorizadas: 10, observacion: null,
  }, '2026-12-01T08:00');
  const session = { atencion_id: 1, fecha_hora: '2026-12-07T10:00', observacion: null };
  await care.saveSession(db, null, { ...session, estado: 'realizada' });
  await care.saveSession(db, null, { ...session, estado: 'ausente' });
  assert.equal((await care.getCare(db, 1))!.realizadas, 1);
  await care.deleteCare(db, 1);
  assert.equal(await care.getCare(db, 1), null);
});

test('sesiones por confirmar y próximas', () => {
  const plan = {
    id: 1, dias_semana: '1,2,3,4,5', hora: '10:00', sesiones_autorizadas: 10, realizadas: 0,
    creado_en: '2026-12-03T08:00',
  };
  // Jueves 3 a lunes 7 al mediodía: el viernes 4 ya está registrado.
  const { unresolved, upcoming } = expectedSessions(plan, ['2026-12-04T10:00'], '2026-12-07T12:00');
  assert.deepEqual(unresolved.map((s) => s.fecha_hora), ['2026-12-03T10:00', '2026-12-07T10:00']);
  assert.equal(upcoming[0].fecha_hora, '2026-12-08T10:00');
  // Quedan 2: ya están pendientes de confirmar, no se agendan de más.
  const two = expectedSessions({ ...plan, realizadas: 8 }, [], '2026-12-07T12:00');
  assert.equal(two.unresolved.length + two.upcoming.length, 2);
  assert.equal(expectedSessions({ ...plan, realizadas: 10 }, [], '2026-12-07T12:00').unresolved.length, 0);
});

test('la migración conserva las atenciones y sesiones anteriores', () => {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON');
  const source = readFileSync(new URL('../src/db/schema.ts', import.meta.url), 'utf8');
  const scripts = [...source.matchAll(/`([^`]*)`/g)].map((m) => m[1]);
  for (const sql of scripts.slice(0, 5)) raw.exec(sql);
  raw.exec(`INSERT INTO usuario (nombre, email) VALUES ('c', 'c@x');
    INSERT INTO anciana (dni, usuario_id, nombre, fecha_nacimiento, grupo_sanguineo) VALUES (1000000, 1, 'a', '1940-01-01', '0+');
    INSERT INTO profesional (nombre, anciana_dni, establecimiento_atencion) VALUES ('Lic. X', 1000000, 'Centro Y');
    INSERT INTO atencion (anciana_dni, profesional_id, tipo) VALUES (1000000, 1, 'Kinesiología');
    INSERT INTO sesion (atencion_id, fecha_hora, estado) VALUES (1, '2026-12-01T10:00', 'realizada')`);
  raw.exec(`BEGIN; ${scripts[5]}; COMMIT`);
  const row: any = raw.prepare('SELECT c.nombre, s.estado FROM atencion a JOIN centro c ON c.id = a.centro_id JOIN sesion s ON s.atencion_id = a.id').get();
  assert.deepEqual([row.nombre, row.estado], ['Centro Y', 'realizada']);
  assert.equal(raw.prepare('PRAGMA foreign_key_check').all().length, 0);
});

test('agenda todas las autorizadas y corre la que no se hizo', () => {
  const plan = {
    id: 1, dias_semana: '1,2,3,4,5', hora: '10:00', sesiones_autorizadas: 10, realizadas: 0,
    creado_en: '2026-12-07T08:00',
  };
  const before = expectedSessions(plan, [], '2026-12-07T08:00').upcoming;
  assert.equal(before.length, 10);
  assert.equal(before.at(-1)!.fecha_hora, '2026-12-18T10:00');
  // El martes 8 fue feriado: siguen siendo 10 y la última pasa al lunes 21.
  const after = expectedSessions(plan, ['2026-12-08T10:00'], '2026-12-07T08:00').upcoming;
  assert.equal(after.length, 10);
  assert.equal(after.at(-1)!.fecha_hora, '2026-12-21T10:00');
  assert.equal(after.at(-1)!.number, 10);
});
