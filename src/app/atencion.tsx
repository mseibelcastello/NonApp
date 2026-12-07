import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { getCare, listSessions } from '@/db';
import { CareDetail } from '@/features/care/care-detail';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function CareScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const load = useCallback(
    async (db: SQLiteDatabase) => ({ care: await getCare(db, id), sessions: await listSessions(db, id) }),
    [id],
  );
  const { data, error } = useFocusQuery(load);

  return (
    <FormTemplate>
      <Stack.Screen options={{ title: data?.care?.tipo ?? 'Atención' }} />
      {data?.care ? (
        <CareDetail
          care={data.care}
          sessions={data.sessions}
          onSession={(session) =>
            router.push({ pathname: '/sesion', params: session ? { atencion: id, id: session } : { atencion: id } })
          }
          onEdit={() => router.push({ pathname: '/editar-atencion', params: { id } })}
        />
      ) : (
        <EmptyState message={error ?? (data ? 'Esta atención ya no existe.' : 'Cargando...')} />
      )}
    </FormTemplate>
  );
}
