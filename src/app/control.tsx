import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { getControl, type ControlType } from '@/db';
import { ControlForm } from '@/features/controls/control-form';
import { KINDS } from '@/features/controls/logic';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function ControlScreen() {
  const params = useLocalSearchParams<{ tipo: ControlType; id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const load = useCallback(
    async (db: SQLiteDatabase) => ({ control: id === null ? null : await getControl(db, id) }),
    [id],
  );
  const { data, error } = useFocusQuery(load);

  return (
    <FormTemplate>
      <Stack.Screen
        options={{ title: `${id === null ? 'Registrar' : 'Editar'} ${KINDS[params.tipo].label.toLowerCase()}` }}
      />
      {data ? (
        <ControlForm type={params.tipo} control={data.control} onDone={() => router.back()} />
      ) : (
        <EmptyState message={error ?? 'Cargando...'} />
      )}
    </FormTemplate>
  );
}
