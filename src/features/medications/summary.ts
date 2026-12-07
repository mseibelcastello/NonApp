import type { SQLiteDatabase } from 'expo-sqlite';

import { listMedicationsWithPlan } from '@/db';

import { localDate } from './logic';
import { stockStatus, type StockStatus } from './treatment';

export async function loadWithStatus(db: SQLiteDatabase) {
  const today = localDate(new Date());
  const list = await listMedicationsWithPlan(db, today);
  return list.map((m) => ({ ...m, status: stockStatus(m, today) }));
}

export function describeStatus(status: StockStatus) {
  if (status?.kind === 'finished') return 'Tratamiento terminado';
  if (status?.kind === 'short') return `⚠️ No alcanza: faltan ${status.missing}`;
  return status?.kind === 'low' ? '⚠️ Queda poco' : null;
}
