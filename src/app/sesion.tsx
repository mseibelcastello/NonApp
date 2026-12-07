import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { listSessions } from '@/db';
import { SessionForm } from '@/features/care/session-form';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function SessionScreen() {
  const params = useLocalSearchParams<{ atencion: string; id?: string }>();
  const careId = Number(params.atencion);
  const load = useCallback(
    async (db: SQLiteDatabase) => ({
      session: (await listSessions(db, careId)).find((s) => String(s.id) === params.id) ?? null,
    }),
    [careId, params.id],
  );
  const { data, error } = useFocusQuery(load);

  return (
    <FormTemplate>
      <Stack.Screen options={{ title: params.id ? 'Editar sesión' : 'Registrar sesión' }} />
      {data ? (
        <SessionForm careId={careId} session={data.session} onDone={() => router.back()} />
      ) : (
        <EmptyState message={error ?? 'Cargando...'} />
      )}
    </FormTemplate>
  );
}
