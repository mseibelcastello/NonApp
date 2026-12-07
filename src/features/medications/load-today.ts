import type { SQLiteDatabase } from 'expo-sqlite';

import {
  listAppointments,
  listCare,
  listControlPlan,
  listControls,
  listPendingTakes,
  listSessions,
  listTakesOfDay,
  type ControlType,
  type ScheduledTake,
} from '@/db';
import { SESSION_LABELS } from '@/features/care/logic';
import { doneSlots, KINDS } from '@/features/controls/logic';

import { localDate, localDateTime, weekDay } from './logic';
import { groupTakes } from './today';
import { addDays } from './treatment';

/** Hasta dónde se buscan tomas sin registrar. */
const DAYS_BACK = 30;

export type Take = ScheduledTake & { date: string };

/** Un control programado para hoy. */
export type ControlSlot = { control: ControlType; nombre: string; date: string; hora: string; estado: 'dada' | null };

async function controlSlots(db: SQLiteDatabase, today: string, day: string) {
  const plan = (await listControlPlan(db)).filter((p) => p.dias_semana.includes(day));
  const slots: ControlSlot[] = [];
  for (const type of new Set(plan.map((p) => p.tipo))) {
    const times = plan.filter((p) => p.tipo === type).map((p) => p.hora);
    const recorded = (await listControls(db, type))
      .filter((c) => c.fecha_hora.startsWith(today))
      .map((c) => c.fecha_hora.slice(11));
    const done = doneSlots(times, recorded);
    const nombre = `Control de ${KINDS[type].label.toLowerCase()}`;
    for (const hora of times) {
      slots.push({ control: type, nombre, date: today, hora, estado: done.has(hora) ? 'dada' : null });
    }
  }
  return slots;
}

/** Un turno médico de hoy. */
export type VisitSlot = { visit: number; nombre: string; date: string; hora: string; estado: 'dada' | null };

async function visitSlots(db: SQLiteDatabase, today: string): Promise<VisitSlot[]> {
  return (await listAppointments(db))
    .filter((a) => a.estado !== 'cancelado' && a.fecha_hora.startsWith(today))
    .map((a) => ({
      visit: a.id,
      nombre: `Turno: ${a.profesional}`,
      date: today,
      hora: a.fecha_hora.slice(11),
      estado: a.estado === 'realizado' ? 'dada' : null,
    }));
}

/** Una sesión que toca hoy, o ya registrada hoy. */
export type CareSlot = { care: number; nombre: string; date: string; hora: string; estado: 'dada' | null; result?: string };

async function careSlots(db: SQLiteDatabase, today: string, day: string) {
  const slots: CareSlot[] = [];
  for (const c of await listCare(db)) {
    const session = (await listSessions(db, c.id)).find((s) => s.fecha_hora.startsWith(today));
    // Con las sesiones completas no se reclama otra.
    const complete = c.sesiones_autorizadas !== null && c.realizadas >= c.sesiones_autorizadas;
    if (!session && (!c.dias_semana?.includes(day) || complete)) continue;
    slots.push({
      care: c.id,
      nombre: c.tipo,
      date: today,
      hora: session?.fecha_hora.slice(11) ?? c.hora ?? '23:59',
      estado: session ? 'dada' : null,
      result: session ? SESSION_LABELS[session.estado] : undefined,
    });
  }
  return slots;
}

export async function loadToday(db: SQLiteDatabase) {
  const now = new Date();
  const today = localDate(now);
  const previous = Array.from({ length: DAYS_BACK }, (_, i) => {
    const date = addDays(today, -(i + 1));
    return { date, day: weekDay(new Date(`${date}T12:00`)) };
  });
  const takes: (Take | ControlSlot | VisitSlot | CareSlot)[] = [
    ...(await careSlots(db, today, weekDay(now))),
    ...(await visitSlots(db, today)),
    ...(await controlSlots(db, today, weekDay(now))),
    ...(await listPendingTakes(db, previous)),
    ...(await listTakesOfDay(db, today, weekDay(now))).map((t) => ({ ...t, date: today })),
  ];
  return { today, ...groupTakes(takes, localDateTime(now)) };
}
