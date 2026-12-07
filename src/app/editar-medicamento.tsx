import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { getMedication, listSchedules } from '@/db';
import { MedicationForm } from '@/features/medications/medication-form';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function EditMedicationScreen() {
  const params = useLocalSearchParams<{ id?: string; code?: string }>();
  const id = params.id ? Number(params.id) : null;
  const load = useCallback(
    async (db: SQLiteDatabase) =>
      id === null
        ? { medication: null, schedules: [] }
        : { medication: await getMedication(db, id), schedules: await listSchedules(db, id) },
    [id],
  );
  const { data, error } = useFocusQuery(load);

  if (!data) return <ScreenTemplate><EmptyState message={error ?? 'Cargando...'} /></ScreenTemplate>;

  return (
    <>
      <Stack.Screen options={{ title: id === null ? 'Nuevo medicamento' : 'Editar medicamento' }} />
      <MedicationForm
        medication={data.medication}
        initialCode={params.code}
        schedules={data.schedules}
        onSaved={() => router.back()}
      />
    </>
  );
}
