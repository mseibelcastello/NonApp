import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { EMPTY_VALUES, maskDate, parseDate, toValues, validate } from '../src/features/elder/form.ts';

const valid = { ...EMPTY_VALUES, dni: '5.123.456', name: ' Rosa ', birthDate: '07/03/1940', bloodGroup: '0+' as const };

test('máscara de fecha', () => {
  assert.equal(maskDate('0703'), '07/03');
  assert.equal(maskDate('07/03/19405'), '07/03/1940');
});
test('rechaza fechas inexistentes o futuras', () => {
  assert.equal(parseDate('31/02/1940'), null);
  assert.equal(parseDate('01/01/2999'), null);
  assert.equal(parseDate('29/02/1940'), '1940-02-29');
});
test('exige los datos obligatorios', () =>
  assert.deepEqual(Object.keys(validate(EMPTY_VALUES).errors!), ['dni', 'name', 'birthDate', 'bloodGroup']));
test('normaliza y deja nulos los opcionales vacíos', () => {
  const { elder } = validate(valid);
  assert.equal(elder!.dni, 5123456);
  assert.equal(elder!.nombre, 'Rosa');
  assert.equal(elder!.alergias, null);
  assert.equal(toValues(elder!).birthDate, '07/03/1940');
});
test('la ficha válida entra en la base', () => {
  const source = readFileSync(new URL('../src/db/schema.ts', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(source.slice(source.indexOf('`') + 1, source.lastIndexOf('`')));
  db.exec("INSERT INTO usuario (nombre, email) VALUES ('c', 'c@x')");
  const e = validate(valid).elder!;
  db.prepare(
    'INSERT INTO anciana (dni, nombre, fecha_nacimiento, grupo_sanguineo, usuario_id) VALUES (?, ?, ?, ?, 1)',
  ).run(e.dni, e.nombre, e.fecha_nacimiento, e.grupo_sanguineo);
});
