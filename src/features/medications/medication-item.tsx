import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/atoms';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type MedicationItemProps = {
  name: string;
  /** Dosis y frecuencia. */
  detail: string;
  stock: number;
  unit: string;
  /** Falta stock: se pinta de rojo. */
  warning?: string;
  /** Suspendido o terminado. */
  inactive?: string;
  onPress: () => void;
};

/** El nombre y lo que queda se ven primero; el resto acompaña. */
export function MedicationItem({ name, detail, stock, unit, warning, inactive, onPress }: MedicationItemProps) {
  const theme = useTheme();
  const note = inactive ?? warning;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        {
          backgroundColor: warning ? theme.lateSoft : theme.surface,
          borderLeftColor: warning ? theme.late : inactive ? theme.border : theme.primary,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <View style={styles.what}>
        <AppText variant="subtitle" color={inactive ? 'textSecondary' : 'text'}>{name}</AppText>
        <AppText variant="small" color="textSecondary">{detail}</AppText>
        {note ? (
          <AppText variant="small" color={inactive ? 'textSecondary' : 'late'} style={styles.bold}>{note}</AppText>
        ) : null}
      </View>
      <View style={styles.stock}>
        <AppText variant="title" color={warning ? 'late' : inactive ? 'textSecondary' : 'primary'}>{stock}</AppText>
        <AppText variant="small" color="textSecondary">{unit}</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderLeftWidth: 8,
  },
  what: { flex: 1, gap: Spacing.xs },
  stock: { alignItems: 'center', minWidth: 64 },
  bold: { fontWeight: '700' },
});
