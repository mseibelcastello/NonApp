import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Icon } from '@/components/atoms';
import { EmptyState, ListItem } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Radius, Spacing } from '@/constants/theme';
import { listControlPlan, listControls, type ControlType } from '@/db';
import { ControlRow } from '@/features/controls/control-row';
import { formatValue, formatWhen, KINDS } from '@/features/controls/logic';
import { describeDays, joinTimes } from '@/features/medications/logic';
import { useFocusQuery } from '@/hooks/use-focus-query';
import { useTheme } from '@/hooks/use-theme';

/** Cuántos registros se ven antes de ir al historial. */
const RECENT = 5;

export default function ControlScreenByType() {
  const { tipo } = useLocalSearchParams<{ tipo: ControlType }>();
  const theme = useTheme();
  const load = useCallback(
    async (db: SQLiteDatabase) => ({
      list: await listControls(db, tipo),
      plan: (await listControlPlan(db)).filter((p) => p.tipo === tipo),
    }),
    [tipo],
  );
  const { data, error } = useFocusQuery(load);
  const [latest, ...older] = data?.list.slice(0, RECENT) ?? [];
  const name = KINDS[tipo].label.toLowerCase();
  const open = (id?: number) => router.push({ pathname: '/control', params: id ? { tipo, id } : { tipo } });

  return (
    <FormTemplate>
      <Stack.Screen options={{ title: KINDS[tipo].label }} />
      <Button large icon={KINDS[tipo].icon} title={`Registrar ${name}`} onPress={() => open()} />
      {data ? (
        <ListItem
          title="Control periódico"
          subtitle={
            data.plan.length
              ? `A las ${joinTimes(data.plan.map((p) => p.hora))} · ${describeDays(data.plan[0].dias_semana)}`
              : 'Sin programar. Tocá para elegir días y horas.'
          }
          trailing={<Icon name={data.plan.length ? 'edit' : 'extra'} color="primary" />}
          onPress={() => router.push({ pathname: '/programar-control', params: { tipo } })}
        />
      ) : null}
      {latest ? (
        <View>
          <AppText variant="subtitle">Últimos registros</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Editar el registro"
            onPress={() => open(latest.id)}
            style={[styles.latest, { backgroundColor: theme.surface }]}>
            <View style={styles.latestData}>
              <AppText variant="small" color="textSecondary">{formatWhen(latest.fecha_hora)}</AppText>
              <AppText variant="title" color="primary">
                {formatValue(latest)} <AppText color="textSecondary">{latest.unidad}</AppText>
              </AppText>
              {latest.pulso ? <AppText>{latest.pulso} pulsaciones</AppText> : null}
              {latest.observacion ? <AppText variant="small">{latest.observacion}</AppText> : null}
            </View>
            <Icon name="edit" color="primary" />
          </Pressable>
          {older.map((c) => (
            <ControlRow key={c.id} control={c} onPress={() => open(c.id)} />
          ))}
        </View>
      ) : (
        <EmptyState message={error ?? (data ? 'Todavía no hay registros.' : 'Cargando...')} />
      )}
      {latest ? (
        <View style={styles.more}>
          <View style={styles.half}>
            <Button
              icon="chart"
              title="Ver gráfico"
              variant="secondary"
              onPress={() => router.push({ pathname: '/grafico', params: { tipo } })}
            />
          </View>
          <View style={styles.half}>
            <Button
              icon="takes"
              title="Ver historial"
              variant="secondary"
              onPress={() => router.push({ pathname: '/historial', params: { tipo } })}
            />
          </View>
        </View>
      ) : null}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  latest: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    marginTop: Spacing.sm,
    borderRadius: Radius.md,
  },
  latestData: { flex: 1 },
  more: { flexDirection: 'row', gap: Spacing.sm },
  half: { flex: 1 },
});
