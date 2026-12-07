import { StyleSheet, View } from 'react-native';

import { AppText, Chip } from '@/components/atoms';
import { Spacing } from '@/constants/theme';

export type ChipOption<T extends string> = { value: T; label: string };

export type ChipGroupProps<T extends string> = {
  label: string;
  options: readonly ChipOption<T>[];
  selected: readonly T[];
  onToggle: (value: T) => void;
  /** Todas las opciones en una línea, por ejemplo los días de la semana. */
  singleRow?: boolean;
};

/** La pantalla decide si la selección es única o múltiple. */
export function ChipGroup<T extends string>({
  label,
  options,
  selected,
  onToggle,
  singleRow,
}: ChipGroupProps<T>) {
  return (
    <View style={styles.group}>
      <AppText variant="small" color="textSecondary">
        {label}
      </AppText>
      <View style={[styles.chips, singleRow && styles.row]}>
        {options.map((option) => (
          <Chip
            key={option.value}
            fill={singleRow}
            label={option.label}
            selected={selected.includes(option.value)}
            onPress={() => onToggle(option.value)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  row: { flexWrap: 'nowrap', gap: Spacing.xs },
});
