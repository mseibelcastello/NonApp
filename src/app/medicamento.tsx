import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { EmptyState } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { getMedication, listSchedules } from '@/db';
import { MedicationForm } from '@/features/medications/medication-form';
import { StockPanel } from '@/features/medications/stock-panel';

async function load(db: SQLiteDatabase, id: number | null) {
  if (id === null) return { medication: null, schedules: [] };
  return { medication: await getMedication(db, id), schedules: await listSchedules(db, id) };
}

export default function MedicationScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const [data, setData] = useState<Awaited<ReturnType<typeof load>>>();
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(
    () => load(db, id).then(setData).catch((e: Error) => setError(e.message)),
    [db, id],
  );
  useEffect(() => {
    reload();
  }, [reload]);

  if (!data) return <ScreenTemplate><EmptyState message={error ?? 'Cargando...'} /></ScreenTemplate>;

  return (
    <MedicationForm medication={data.medication} schedules={data.schedules} onSaved={() => router.back()}>
      {data.medication ? <StockPanel medication={data.medication} onChange={reload} /> : null}
    </MedicationForm>
  );
}
