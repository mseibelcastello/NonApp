import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/atoms';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TakeItemProps = {
  hour: string;
  /** DD/MM, solo para tomas de otros días. */
  date?: string;
  name: string;
  dose: string;
  /** Qué se registró. Las pendientes no lo llevan: ya lo dice su sección. */
  status?: string;
  tone: 'late' | 'waiting' | 'done';
  onPress: () => void;
};

/** Se lee de izquierda a derecha: cuándo, qué y cómo quedó. */
export function TakeItem({ hour, date, name, dose, status, tone, onPress }: TakeItemProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        { backgroundColor: theme[`${tone}Soft`], borderLeftColor: theme[tone], opacity: pressed ? 0.7 : 1 },
      ]}>
      <View style={styles.time}>
        <AppText variant="subtitle">{hour}</AppText>
        {date ? <AppText variant="small" color={tone}>{date}</AppText> : null}
      </View>
      <View style={styles.what}>
        <AppText style={styles.name}>{name}</AppText>
        <AppText variant="small" color="textSecondary">{dose}</AppText>
      </View>
      {status ? (
        <View style={[styles.badge, { borderColor: theme[tone] }]}>
          <AppText variant="small" color={tone} style={styles.name}>{status}</AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: TouchTarget,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderLeftWidth: 8,
  },
  time: { minWidth: 56 },
  what: { flex: 1, minWidth: 120, gap: 2 },
  name: { fontWeight: '700' },
  badge: { borderWidth: 1, borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
});
