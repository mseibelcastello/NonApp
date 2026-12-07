import assert from 'node:assert/strict';
import { test } from 'node:test';

import { planReminders } from '../src/features/reminders/plan.ts';

test('junta los remedios de la misma hora y descarta lo pasado', () => {
  const take = (hora: string, nombre: string) => ({ date: '2026-12-07', hora, nombre, dosis: '1 comprimido' });
  const list = planReminders(
    { takes: [take('08:00', 'A'), take('20:00', 'B'), take('20:00', 'C')], controls: [], visits: [] },
    '2026-12-07T12:00',
    10,
  );
  assert.equal(list.length, 1);
  assert.equal(list[0].body, 'B (1 comprimido), C (1 comprimido)');
});

test('un turno avisa el día anterior y unas horas antes', () => {
  const visits = [{ date: '2026-12-10', time: '10:00', name: 'Kinesiología', place: 'Centro' }];
  const list = planReminders({ takes: [], controls: [], visits }, '2026-12-07T12:00', 10);
  assert.deepEqual(list.map((r) => r.at), ['2026-12-09T10:00', '2026-12-10T08:00']);
  const noTime = [{ ...visits[0], time: null }];
  assert.deepEqual(
    planReminders({ takes: [], controls: [], visits: noTime }, '2026-12-07T12:00', 10).map((r) => r.at),
    ['2026-12-09T20:00', '2026-12-10T08:00'],
  );
  assert.equal(planReminders({ takes: [], controls: [], visits }, '2026-12-07T12:00', 1).length, 1);
});
