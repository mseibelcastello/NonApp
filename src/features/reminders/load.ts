import type { SQLiteDatabase } from 'expo-sqlite';

import { listAppointments, listControlPlan, listTakesOfDay } from '@/db';
import { loadSessions } from '@/features/care/load-sessions';
import { KINDS } from '@/features/controls/logic';
import { localDate, weekDay } from '@/features/medications/logic';
import { addDays } from '@/features/medications/treatment';

import type { ReminderSources } from './plan';

/** Días que se dejan programados; se renuevan cada vez que se abre la app. */
const DAYS = 14;

export async function loadReminderSources(db: SQLiteDatabase, now: Date): Promise<ReminderSources> {
  const sources: ReminderSources = { takes: [], controls: [], visits: [] };
  const plan = await listControlPlan(db);

  for (let i = 0; i < DAYS; i++) {
    const date = addDays(localDate(now), i);
    const day = weekDay(new Date(`${date}T12:00`));
    for (const t of await listTakesOfDay(db, date, day)) {
      // Las ya registradas no se vuelven a avisar.
      if (t.estado === null) {
        sources.takes.push({ date, hora: t.hora, nombre: t.nombre, dosis: `${t.dosis_toma} ${t.unidad}` });
      }
    }
    for (const p of plan) {
      if (p.dias_semana.includes(day)) {
        sources.controls.push({ date, hora: p.hora, nombre: `Control de ${KINDS[p.tipo].label.toLowerCase()}` });
      }
    }
  }

  const last = addDays(localDate(now), DAYS);
  for (const a of await listAppointments(db)) {
    if (a.estado === 'pendiente' && a.fecha_hora.slice(0, 10) <= last) {
      sources.visits.push({
        date: a.fecha_hora.slice(0, 10),
        time: a.fecha_hora.slice(11),
        name: a.profesional,
        place: a.lugar,
      });
    }
  }
  for (const { care, fecha_hora } of (await loadSessions(db)).upcoming) {
    if (fecha_hora.slice(0, 10) <= last) {
      sources.visits.push({
        date: fecha_hora.slice(0, 10),
        time: care.hora,
        name: care.tipo,
        place: care.centro,
      });
    }
  }
  return sources;
}
