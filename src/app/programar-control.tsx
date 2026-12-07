import { router, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { listControlPlan, type ControlType } from '@/db';
import { PlanForm } from '@/features/controls/plan-form';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function ControlPlanScreen() {
  const { tipo } = useLocalSearchParams<{ tipo: ControlType }>();
  const load = useCallback(
    async (db: SQLiteDatabase) => (await listControlPlan(db)).filter((p) => p.tipo === tipo),
    [tipo],
  );
  const { data, error } = useFocusQuery(load);

  return (
    <FormTemplate>
      {data ? (
        <PlanForm type={tipo} plan={data} onDone={() => router.back()} />
      ) : (
        <EmptyState message={error ?? 'Cargando...'} />
      )}
    </FormTemplate>
  );
}
