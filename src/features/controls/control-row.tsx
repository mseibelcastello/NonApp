import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon } from '@/components/atoms';
import { Spacing, TouchTarget } from '@/constants/theme';
import type { Control } from '@/db';
import { useTheme } from '@/hooks/use-theme';

import { formatValue, formatWhen } from './logic';

/** Renglón compacto del historial: cuándo, cuánto y, si hay, la observación. */
export function ControlRow({ control: c, onPress }: { control: Control; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Editar el registro"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: theme.surface, opacity: pressed ? 0.6 : 1 }]}>
      <View style={styles.data}>
        <View style={styles.line}>
          <AppText variant="small" color="textSecondary" style={styles.when}>{formatWhen(c.fecha_hora)}</AppText>
          <AppText style={styles.value}>{formatValue(c)}</AppText>
          {c.pulso ? <AppText variant="small" color="textSecondary">{c.pulso} puls.</AppText> : null}
        </View>
        {c.observacion ? (
          <AppText variant="small" color="textSecondary" numberOfLines={1}>{c.observacion}</AppText>
        ) : null}
      </View>
      <Icon name="edit" size={20} color="primary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: TouchTarget, borderBottomWidth: 1 },
  data: { flex: 1, paddingVertical: Spacing.xs },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: Spacing.md },
  when: { minWidth: 88 },
  value: { fontWeight: '700' },
});
