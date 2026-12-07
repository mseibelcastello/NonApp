import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { AppText } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { FormTemplate, ScreenTemplate } from '@/components/templates';
import { getMedication } from '@/db';
import { StockForm, type StockAction } from '@/features/medications/stock-form';
import { useFocusQuery } from '@/hooks/use-focus-query';

const TITLES: Record<StockAction, string> = {
  compra: 'Cargar compra',
  conteo: 'Contar lo que hay',
  exceso: 'Toma en exceso',
};

export default function StockScreen() {
  const params = useLocalSearchParams<{ id: string; accion: StockAction }>();
  const id = Number(params.id);
  const load = useCallback((db: SQLiteDatabase) => getMedication(db, id), [id]);
  const { data: medication, error } = useFocusQuery(load);
  const [failure, setFailure] = useState<string | null>(null);

  if (!medication) return <ScreenTemplate><EmptyState message={error ?? 'Cargando...'} /></ScreenTemplate>;

  return (
    <FormTemplate>
      <Stack.Screen options={{ title: TITLES[params.accion] }} />
      <AppText variant="subtitle">{medication.nombre}</AppText>
      <AppText>Quedan {medication.stock_actual} {medication.unidad}</AppText>
      <StockForm medication={medication} action={params.accion} onDone={() => router.back()} onError={setFailure} />
      {failure ? <AppText color="danger">{failure}</AppText> : null}
    </FormTemplate>
  );
}
