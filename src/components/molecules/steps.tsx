import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/atoms';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type StepsProps = {
  labels: readonly string[];
  current: number;
  /** Si se puede saltar a cualquiera; si no, solo volver a los anteriores. */
  free?: boolean;
  onSelect: (step: number) => void;
};

export function Steps({ labels, current, free, onSelect }: StepsProps) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {labels.map((label, index) => {
        const reached = free || index <= current;
        return (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: index === current }}
            disabled={!reached}
            onPress={() => onSelect(index)}
            style={styles.step}>
            <View style={[styles.line, { backgroundColor: reached && index <= current ? theme.primary : theme.surface }]} />
            <AppText
              variant="small"
              color={index === current ? 'primary' : 'textSecondary'}
              style={index === current && styles.current}>
              {index + 1}. {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.sm },
  step: { flex: 1, gap: Spacing.xs, minHeight: TouchTarget },
  line: { height: 8, borderRadius: Radius.full },
  current: { fontWeight: '700' },
});
