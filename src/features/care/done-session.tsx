import { Pressable, StyleSheet } from 'react-native';

import { AppText, Badge } from '@/components/atoms';
import { Radius, Spacing } from '@/constants/theme';
import type { Care, Session } from '@/db';
import { formatDay } from '@/features/appointments/logic';
import { useTheme } from '@/hooks/use-theme';

import { SESSION_LABELS } from './logic';

/** Una sesión ya registrada, con lo que pasó bien a la vista. */
export function DoneSessionItem({ care, session: s, onPress }: { care: Care; session: Session; onPress: () => void }) {
  const theme = useTheme();
  const tone = s.estado === 'realizada' ? 'done' : 'late';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        { backgroundColor: theme[`${tone}Soft`], borderLeftColor: theme[tone], opacity: pressed ? 0.7 : 1 },
      ]}>
      <AppText style={styles.bold}>{formatDay(s.fecha_hora)}</AppText>
      <AppText variant="subtitle">{care.tipo}</AppText>
      <AppText variant="small" color="textSecondary">{care.centro}</AppText>
      <Badge label={SESSION_LABELS[s.estado]} tone={tone} />
      {s.observacion ? <AppText>{s.observacion}</AppText> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: { gap: Spacing.xs, padding: Spacing.md, borderRadius: Radius.md, borderLeftWidth: 8 },
  bold: { fontWeight: '700' },
});
