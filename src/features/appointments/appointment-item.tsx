import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Badge, Button } from '@/components/atoms';
import { CallButton } from '@/components/molecules';
import { Radius, Spacing } from '@/constants/theme';
import type { Appointment } from '@/db';
import { useTheme } from '@/hooks/use-theme';

import { formatDay } from './logic';
import { appointmentStatus, MISSED } from './status';

/** Primero cuándo, después con quién y dónde. */
export function AppointmentItem({ appointment: a, late, onPress, onResult }: {
  appointment: Appointment;
  /** Ya pasó y no se dijo qué ocurrió. */
  late?: boolean;
  onPress: () => void;
  /** Muestra los botones para decir de un toque si fue. */
  onResult?: (attended: boolean) => void;
}) {
  const theme = useTheme();
  const { label, tone } = appointmentStatus(a, late);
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
      {label ? <Badge label={label} tone={tone} /> : null}
      {a.resultado?.startsWith(`${MISSED}: `) ? <AppText>Motivo: {a.resultado.slice(MISSED.length + 2)}</AppText> : null}
      {onResult ? (
        <>
          <Button title="Asistió" onPress={() => onResult(true)} />
          <Button title={MISSED} variant="secondary" onPress={() => onResult(false)} />
        </>
      ) : null}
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
