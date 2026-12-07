import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { getCare, listCenters } from '@/db';
import { CareForm } from '@/features/care/care-form';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function EditCareScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const load = useCallback(
    async (db: SQLiteDatabase) => ({
      care: id === null ? null : await getCare(db, id),
      centers: await listCenters(db),
    }),
    [id],
  );
  const { data, error } = useFocusQuery(load);

  return (
    <FormTemplate>
      <Stack.Screen options={{ title: id === null ? 'Nueva atención' : 'Editar atención' }} />
      {!data ? (
        <EmptyState message={error ?? 'Cargando...'} />
      ) : data.centers.length ? (
        <CareForm
          care={data.care}
          centers={data.centers}
          onNewCenter={() => router.push('/centro')}
          onSaved={() => router.back()}
          // Al borrar se salta también el detalle, que ya no existe.
          onDeleted={() => router.dismissTo('/atenciones')}
        />
      ) : (
        <EmptyState
          message="Primero cargá el centro donde se hace."
          actionLabel="Agregar centro"
          onAction={() => router.push('/centro')}
        />
      )}
    </FormTemplate>
  );
}
