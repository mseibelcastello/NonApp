import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/atoms';
import { CallButton } from '@/components/molecules';
import { Radius, Spacing } from '@/constants/theme';
import type { Appointment } from '@/db';
import { useTheme } from '@/hooks/use-theme';

import { formatDay } from './logic';

/** Primero cuándo, después con quién y dónde. */
export function AppointmentItem({ appointment: a, late, onPress }: {
  appointment: Appointment;
  /** Ya pasó y no se dijo qué ocurrió. */
  late?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const tone = late || a.estado === 'cancelado' ? 'late' : a.estado === 'realizado' ? 'done' : 'waiting';
  const status = late ? '¿Qué pasó?' : a.estado === 'pendiente' ? null : a.estado === 'realizado' ? 'Realizado' : 'Cancelado';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        { backgroundColor: theme[`${tone}Soft`], borderLeftColor: theme[tone], opacity: pressed ? 0.7 : 1 },
      ]}>
      <View style={styles.when}>
        <AppText style={styles.bold}>{formatDay(a.fecha_hora)}</AppText>
        <AppText variant="subtitle">{a.fecha_hora.slice(11)}</AppText>
      </View>
      <View style={styles.who}>
        <View style={styles.name}>
          <AppText variant="subtitle">{a.profesional}</AppText>
          <AppText variant="small" color="textSecondary">
            {[a.especialidad, a.lugar].filter(Boolean).join(' · ')}
          </AppText>
        </View>
        {a.telefono ? <CallButton phone={a.telefono} name={a.profesional} /> : null}
      </View>
      {status ? <AppText variant="small" color={tone} style={styles.bold}>{status}</AppText> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: { gap: Spacing.xs, padding: Spacing.md, borderRadius: Radius.md, borderLeftWidth: 8 },
  when: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' },
  bold: { fontWeight: '700' },
  who: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { flex: 1 },
});
