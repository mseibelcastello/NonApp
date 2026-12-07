import { router, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { AppText, Button } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { FormTemplate, ScreenTemplate } from '@/components/templates';
import { listSchedules } from '@/db';
import { joinTimes, WEEK_DAYS } from '@/features/medications/logic';
import { describeStatus, loadWithStatus } from '@/features/medications/summary';
import { useFocusQuery } from '@/hooks/use-focus-query';

const date = (iso: string) => iso.split('-').reverse().join('/');

/** Resumen de un medicamento, con las acciones del día a día. */
export default function MedicationScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const load = useCallback(
    async (db: SQLiteDatabase) => ({
      medication: (await loadWithStatus(db)).find((m) => m.id === id),
      schedules: await listSchedules(db, id),
    }),
    [id],
  );
  const { data, error } = useFocusQuery(load);
  const m = data?.medication;

  if (!data || !m) return <ScreenTemplate><EmptyState message={error ?? 'Cargando...'} /></ScreenTemplate>;

  const times = data.schedules.map((s) => s.hora);
  const days = data.schedules[0]?.dias_semana.split(',') ?? [];
  const frequency =
    m.intervalo_dias > 1
      ? `Cada ${m.intervalo_dias * 24} horas, desde el ${date(m.fecha_inicio!)}`
      : days.length === WEEK_DAYS.length
        ? 'Todos los días'
        : WEEK_DAYS.filter((d) => days.includes(d.value)).map((d) => d.label).join(', ');
  const duration = m.hasta_terminar ? 'Hasta terminar la caja' : m.fecha_fin ? `Hasta el ${date(m.fecha_fin)}` : null;
  const warning = describeStatus(m.status);
  const open = (accion: 'compra' | 'conteo' | 'exceso') => router.push({ pathname: '/stock', params: { id, accion } });

  return (
    <FormTemplate>
      <AppText variant="subtitle">{m.nombre}{m.activo ? '' : ' (suspendido)'}</AppText>
      <AppText>
        {m.dosis_toma} {m.unidad}
        {times.length ? ` a las ${joinTimes(times)}` : ', sin horarios'}
      </AppText>
      {times.length ? <AppText>{frequency}</AppText> : null}
      {duration ? <AppText>{duration}</AppText> : null}
      {m.observacion ? <AppText>{m.observacion}</AppText> : null}
      <AppText variant="subtitle">Quedan {m.stock_actual} {m.unidad}</AppText>
      {warning ? <AppText color="danger">{warning}</AppText> : null}
      <Button title="Cargar una compra" onPress={() => open('compra')} />
      <Button title="Contar lo que hay" variant="secondary" onPress={() => open('conteo')} />
      <Button title="Registrar toma en exceso" variant="secondary" onPress={() => open('exceso')} />
      <Button
        title="Editar medicamento"
        variant="secondary"
        onPress={() => router.push({ pathname: '/editar-medicamento', params: { id } })}
      />
    </FormTemplate>
  );
}
