import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppText } from './app-text';

export type ChipProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  selected?: boolean;
  /** Reparte el ancho de la fila en partes iguales. */
  fill?: boolean;
};

/** Opción seleccionable: días de la semana, estado de una toma, etc. */
export function Chip({ label, selected = false, fill, ...rest }: ChipProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        fill && styles.fill,
        {
          backgroundColor: selected ? theme.primary : theme.surface,
          borderColor: selected ? theme.primary : theme.border,
        },
      ]}
      {...rest}>
      <AppText
        variant="small"
        color={selected ? 'onPrimary' : 'text'}
        numberOfLines={fill ? 1 : undefined}
        // En una fila apretada la letra agrandada del sistema se limita para que no se corra.
        maxFontSizeMultiplier={fill ? 1.15 : undefined}
        style={fill && styles.fillLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: TouchTarget,
    minWidth: TouchTarget,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: { flex: 1, flexBasis: 0, minWidth: 0, paddingHorizontal: 0 },
  fillLabel: { alignSelf: 'stretch', textAlign: 'center' },
});
