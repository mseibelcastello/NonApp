import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Badge, Button } from '@/components/atoms';
import { Radius, Spacing } from '@/constants/theme';
import type { SessionState } from '@/db';
import { formatDay } from '@/features/appointments/logic';
import { useTheme } from '@/hooks/use-theme';

import type { PendingSession } from './load-sessions';
import { SESSION_LABELS } from './logic';

export type PendingSessionItemProps = {
  session: PendingSession;
  /** Ya pasó y falta confirmar. */
  late?: boolean;
  /** En las de hoy y las atrasadas: qué ocurrió, de un toque. */
  onResult?: (state: SessionState) => void;
  onPress: () => void;
};

export function PendingSessionItem({ session: { care, fecha_hora, number }, late, onResult, onPress }: PendingSessionItemProps) {
  const theme = useTheme();
  const tone = late ? 'late' : 'waiting';
  const time = care.hora ? fecha_hora.slice(11) : '';
  return (
    <View style={[styles.item, { backgroundColor: theme[`${tone}Soft`], borderLeftColor: theme[tone] }]}>
      <Pressable accessibilityRole="button" onPress={onPress}>
        <View style={styles.when}>
          <AppText style={styles.bold}>{formatDay(fecha_hora)}</AppText>
          <AppText variant="subtitle">{time}</AppText>
        </View>
        <AppText variant="subtitle">{care.tipo}</AppText>
        {number ? <AppText>Sesión {number} de {care.sesiones_autorizadas}</AppText> : null}
        <AppText variant="small" color="textSecondary">{care.centro}</AppText>
      </Pressable>
      {late ? <Badge label="Sin confirmar" tone="late" /> : null}
      {onResult ? (
        <View style={styles.actions}>
          {(['realizada', 'ausente', 'cancelada'] as const).map((state) => (
            <Button
              key={state}
              title={SESSION_LABELS[state]}
              variant={state === 'realizada' ? 'primary' : 'secondary'}
              onPress={() => onResult(state)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md, borderLeftWidth: 8 },
  when: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' },
  bold: { fontWeight: '700' },
  actions: { gap: Spacing.sm },
});
