import type { SQLiteDatabase } from 'expo-sqlite';

import { listPendingTakes, listTakesOfDay, type ScheduledTake } from '@/db';

import { localDate, localDateTime, weekDay } from './logic';
import { groupTakes } from './today';
import { addDays } from './treatment';

/** Hasta dónde se buscan tomas sin registrar. */
const DAYS_BACK = 30;

export type Take = ScheduledTake & { date: string };

export async function loadToday(db: SQLiteDatabase) {
  const now = new Date();
  const today = localDate(now);
  const previous = Array.from({ length: DAYS_BACK }, (_, i) => {
    const date = addDays(today, -(i + 1));
    return { date, day: weekDay(new Date(`${date}T12:00`)) };
  });
  const takes: Take[] = [
    ...(await listPendingTakes(db, previous)),
    ...(await listTakesOfDay(db, today, weekDay(now))).map((t) => ({ ...t, date: today })),
  ];
  return { today, ...groupTakes(takes, localDateTime(now)) };
}
