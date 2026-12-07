import type { SQLiteDatabase } from 'expo-sqlite';

import { listCare, listSessions, type Care, type Session } from '@/db';
import { localDateTime } from '@/features/medications/logic';

import { expectedSessions } from './logic';

export type PendingSession = { care: Care; fecha_hora: string; number: number | null };

/** Sesiones de todas las atenciones: las que falta confirmar y las próximas. */
export async function loadSessions(db: SQLiteDatabase) {
  const now = localDateTime(new Date());
  const unresolved: PendingSession[] = [];
  const upcoming: PendingSession[] = [];
  const past: { care: Care; session: Session; fecha_hora: string }[] = [];
  for (const care of await listCare(db)) {
    const sessions = await listSessions(db, care.id);
    past.push(...sessions.map((session) => ({ care, session, fecha_hora: session.fecha_hora })));
    const recorded = sessions.map((s) => s.fecha_hora);
    const expected = expectedSessions(care, recorded, now);
    unresolved.push(...expected.unresolved.map((s) => ({ ...s, care })));
    upcoming.push(...expected.upcoming.map((s) => ({ ...s, care })));
  }
  return { unresolved, upcoming, past };
}
