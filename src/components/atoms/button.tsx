import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppText } from './app-text';
import { Icon, type IconName } from './icon';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger';
  /** Para la acción principal de una pantalla: alto y con ícono. */
  large?: boolean;
  icon?: IconName;
};

export function Button({ title, variant = 'primary', disabled, large, icon, ...rest }: ButtonProps) {
  const theme = useTheme();
  const colors = {
    primary: { background: theme.primary, text: 'onPrimary' },
    secondary: { background: theme.surface, text: 'text' },
    danger: { background: theme.danger, text: 'onDanger' },
  } as const;
  const { background, text } = colors[variant];

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        large && styles.large,
        { backgroundColor: background, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
      ]}
      {...rest}>
      {icon ? <Icon name={icon} size={large ? 40 : 24} color={text} /> : null}
      <AppText variant={large ? 'subtitle' : 'body'} color={text} style={styles.label}>
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TouchTarget,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontWeight: '600', textAlign: 'center' },
  large: { minHeight: 120, gap: Spacing.sm },
});
