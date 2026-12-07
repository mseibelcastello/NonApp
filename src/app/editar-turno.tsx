import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { getAppointment, listProfessionals } from '@/db';
import { AppointmentForm } from '@/features/appointments/appointment-form';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function EditAppointmentScreen() {
  const params = useLocalSearchParams<{ id?: string; profesional?: string }>();
  const id = params.id ? Number(params.id) : null;
  const load = useCallback(
    async (db: SQLiteDatabase) => ({
      appointment: id === null ? null : await getAppointment(db, id),
      professionals: await listProfessionals(db),
    }),
    [id],
  );
  const { data, error } = useFocusQuery(load);

  return (
    <FormTemplate>
      <Stack.Screen options={{ title: id === null ? 'Agendar turno' : 'Cambiar turno' }} />
      {!data ? (
        <EmptyState message={error ?? 'Cargando...'} />
      ) : data.professionals.length ? (
        <AppointmentForm
          appointment={data.appointment}
          professionals={data.professionals}
          initialProfessional={params.profesional}
          onNewProfessional={() => router.push('/profesional')}
          // Vuelve a la lista, tanto si es nuevo como si se cambió desde el detalle.
          onSaved={() => router.back()}
        />
      ) : (
        <EmptyState
          message="Para agendar un turno primero cargá el profesional."
          actionLabel="Agregar profesional"
          onAction={() => router.push('/profesional')}
        />
      )}
    </FormTemplate>
  );
}
