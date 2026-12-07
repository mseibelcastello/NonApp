import { router, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { getCare, listSessions } from '@/db';
import { SessionDetail } from '@/features/care/session-detail';
import { useFocusQuery } from '@/hooks/use-focus-query';

/** Descripción de una sesión de la agenda: con `fecha` si falta, con `id` si ya se registró. */
export default function SessionVisitScreen() {
  const params = useLocalSearchParams<{ atencion: string; fecha?: string; id?: string }>();
  const careId = Number(params.atencion);
  const load = useCallback(
    async (db: SQLiteDatabase) => {
      const sessions = await listSessions(db, careId);
      return {
        care: await getCare(db, careId),
        session:
          sessions.find((s) => (params.id ? String(s.id) === params.id : s.fecha_hora === params.fecha)) ?? null,
      };
    },
    [careId, params.id, params.fecha],
  );
  const { data, error, reload } = useFocusQuery(load);
  const date = data?.session?.fecha_hora ?? params.fecha;

  return (
    <FormTemplate>
      {data?.care && date ? (
        <SessionDetail
          care={data.care}
          date={date}
          session={data.session}
          onChange={reload}
          onEdit={(id) => router.push({ pathname: '/sesion', params: { atencion: careId, id } })}
          onCare={() => router.push({ pathname: '/atencion', params: { id: careId } })}
        />
      ) : (
        <EmptyState message={error ?? (data ? 'Esta sesión ya no existe.' : 'Cargando...')} />
      )}
    </FormTemplate>
  );
}
