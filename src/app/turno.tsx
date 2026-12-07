import { router, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { getAppointment } from '@/db';
import { AppointmentDetail } from '@/features/appointments/appointment-detail';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function AppointmentScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const load = useCallback((db: SQLiteDatabase) => getAppointment(db, id), [id]);
  const { data, error, reload } = useFocusQuery(load);

  return (
    <FormTemplate>
      {data ? (
        <AppointmentDetail
          appointment={data}
          onChange={reload}
          onEdit={() => router.push({ pathname: '/editar-turno', params: { id } })}
        />
      ) : (
        <EmptyState message={error ?? 'Cargando...'} />
      )}
    </FormTemplate>
  );
}
