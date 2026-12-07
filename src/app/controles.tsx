import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Radius, Spacing } from '@/constants/theme';
import { listControls, type ControlType } from '@/db';
import { formatValue, formatWhen, KINDS } from '@/features/controls/logic';
import { useFocusQuery } from '@/hooks/use-focus-query';
import { useTheme } from '@/hooks/use-theme';

const TYPES = Object.keys(KINDS) as ControlType[];

const load = (db: SQLiteDatabase) =>
  Promise.all(TYPES.map(async (type) => ({ type, last: (await listControls(db, type))[0] })));

/** Primero se elige qué registrar; cada control tiene después su pantalla. */
export default function ControlsMenuScreen() {
  const { data, error } = useFocusQuery(load);
  const theme = useTheme();

  return (
    <FormTemplate>
      <AppText variant="title">¿Qué querés registrar?</AppText>
      {error ? <EmptyState message={error} /> : null}
      {data?.map(({ type, last }) => (
        <Pressable
          key={type}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/registros', params: { tipo: type } })}
          style={({ pressed }) => [styles.card, { backgroundColor: theme.surface, opacity: pressed ? 0.7 : 1 }]}>
          {/* Primero qué es, después el último valor; la fecha acompaña. */}
          <View style={styles.heading}>
            <View style={[styles.icon, { backgroundColor: theme.primary }]}>
              <Icon name={KINDS[type].icon} size={22} color="onPrimary" />
            </View>
            <AppText variant="title">{KINDS[type].label}</AppText>
          </View>
          {last ? (
            <View style={styles.data}>
              <AppText color="primary" style={styles.value}>
                {formatValue(last)} <AppText variant="subtitle" color="textSecondary">{last.unidad}</AppText>
              </AppText>
              <AppText color="textSecondary">Último: {formatWhen(last.fecha_hora)}</AppText>
            </View>
          ) : (
            <AppText variant="subtitle" color="textSecondary" style={styles.empty}>Todavía sin registros</AppText>
          )}
        </Pressable>
      ))}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md },
  heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  data: { alignItems: 'center' },
  empty: { textAlign: 'center' },
  icon: { width: 40, height: 40, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 44, fontWeight: '700', textAlign: 'center' },
});
