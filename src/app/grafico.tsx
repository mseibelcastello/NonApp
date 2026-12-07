import { Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { AppText } from '@/components/atoms';
import { ChipGroup, EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { listControls, type ControlType } from '@/db';
import { ControlChart } from '@/features/controls/control-chart';
import { KINDS } from '@/features/controls/logic';
import { localDate } from '@/features/medications/logic';
import { addDays } from '@/features/medications/treatment';
import { useFocusQuery } from '@/hooks/use-focus-query';

const PERIODS = [
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: '90', label: '3 meses' },
  { value: 'all', label: 'Todo' },
] as const;

export default function ChartScreen() {
  const { tipo } = useLocalSearchParams<{ tipo: ControlType }>();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['value']>('30');
  const load = useCallback((db: SQLiteDatabase) => listControls(db, tipo), [tipo]);
  const { data, error } = useFocusQuery(load);
  const from = period === 'all' ? '' : addDays(localDate(new Date()), 1 - Number(period));
  const readings = (data ?? []).filter((c) => c.fecha_hora >= from);

  return (
    <FormTemplate>
      <Stack.Screen options={{ title: `Evolución de ${KINDS[tipo].label.toLowerCase()}` }} />
      <ChipGroup label="Período" options={PERIODS} selected={[period]} onToggle={setPeriod} />
      {readings.length ? (
        <>
          <ControlChart readings={readings} height={280} />
          <AppText color="textSecondary">
            {readings.length} {readings.length === 1 ? 'registro' : 'registros'} · valores en {KINDS[tipo].unit}
          </AppText>
        </>
      ) : (
        <EmptyState message={error ?? 'No hay registros en este período.'} />
      )}
    </FormTemplate>
  );
}
