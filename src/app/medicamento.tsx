import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, type IconName } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { FormTemplate, ScreenTemplate } from '@/components/templates';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { listSchedules } from '@/db';
import { describeFrequency } from '@/features/medications/logic';
import { describeStatus, loadWithStatus } from '@/features/medications/summary';
import { useFocusQuery } from '@/hooks/use-focus-query';
import { useTheme } from '@/hooks/use-theme';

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
  const theme = useTheme();
  const m = data?.medication;

  if (!data || !m) return <ScreenTemplate><EmptyState message={error ?? 'Cargando...'} /></ScreenTemplate>;

  const times = data.schedules.map((s) => s.hora);
  const days = data.schedules[0]?.dias_semana.split(',') ?? [];
  const since = m.intervalo_dias > 1 ? `Desde el ${date(m.fecha_inicio!)}` : null;
  const duration = m.hasta_terminar ? 'Hasta terminar la caja' : m.fecha_fin ? `Hasta el ${date(m.fecha_fin)}` : null;
  const finished = m.status?.kind === 'finished';
  const warning = m.activo && !finished ? describeStatus(m.status) : null;
  const inactive = !m.activo ? 'Suspendido' : finished ? 'Tratamiento terminado' : null;
  const open = (accion: 'compra' | 'conteo' | 'exceso') => router.push({ pathname: '/stock', params: { id, accion } });
  const edit = () => router.push({ pathname: '/editar-medicamento', params: { id } });

  return (
    <FormTemplate>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Editar" onPress={edit} style={styles.edit}>
              <Icon name="edit" color="primary" />
              <AppText color="primary" style={styles.bold}>Editar</AppText>
            </Pressable>
          ),
        }}
      />
      <View>
        <AppText variant="title">{m.nombre}</AppText>
        {inactive ? <AppText color="textSecondary" style={styles.bold}>{inactive}</AppText> : null}
      </View>

      <View style={[styles.block, { backgroundColor: theme.surface }]}>
        <AppText variant="subtitle">
          {m.dosis_toma} {m.unidad} {describeFrequency(times, m.intervalo_dias, days.join())}
        </AppText>
        {times.length ? (
          <View style={styles.times}>
            {times.map((time) => (
              <View key={time} style={[styles.time, { backgroundColor: theme.primary }]}>
                <AppText variant="subtitle" color="onPrimary">{time}</AppText>
              </View>
            ))}
          </View>
        ) : null}
        {since ? <AppText variant="small" color="textSecondary">{since}</AppText> : null}
        {duration ? <AppText variant="small" color="textSecondary">{duration}</AppText> : null}
      </View>

      <View style={[styles.block, styles.stock, { backgroundColor: warning ? theme.lateSoft : theme.surface }]}>
        <AppText variant="small" color="textSecondary">Quedan</AppText>
        <AppText color={warning ? 'late' : 'primary'} style={styles.amount}>{m.stock_actual}</AppText>
        <AppText color="textSecondary">{m.unidad}</AppText>
        {warning ? <AppText color="late" style={styles.bold}>{warning}</AppText> : null}
      </View>

      <View style={styles.actions}>
        <Action icon="buy" label="Cargar compra" onPress={() => open('compra')} />
        <Action icon="count" label="Contar" onPress={() => open('conteo')} />
        <Action icon="extra" label="Toma de más" onPress={() => open('exceso')} />
      </View>

      {m.observacion ? (
        <View style={[styles.block, { backgroundColor: theme.surface }]}>
          <AppText variant="small" color="textSecondary">Observación</AppText>
          <AppText>{m.observacion}</AppText>
        </View>
      ) : null}
    </FormTemplate>
  );
}

function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.action, { borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}>
      <Icon name={icon} size={30} color="primary" />
      <AppText variant="small" style={styles.actionLabel}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edit: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, minHeight: TouchTarget },
  bold: { fontWeight: '700' },
  block: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  time: { borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },
  stock: { alignItems: 'center', gap: 0 },
  amount: { fontSize: 56, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  actionLabel: { textAlign: 'center' },
});
