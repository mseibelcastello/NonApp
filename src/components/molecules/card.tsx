import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { AppText, Icon, type IconName } from '@/components/atoms';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type CardProps = {
  icon: IconName;
  title: string;
  subtitle?: string;
  /** `half` entra de a dos por fila. */
  half?: boolean;
  onPress?: () => void;
  children?: ReactNode;
};

export function Card({ icon, title, subtitle, half, onPress, children }: CardProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        half && styles.half,
        { backgroundColor: theme.surface, opacity: pressed ? 0.7 : 1 },
      ]}>
      <Icon name={icon} size={30} color="primary" />
      <AppText variant="subtitle">{title}</AppText>
      {subtitle ? <AppText variant="small" color="textSecondary">{subtitle}</AppText> : null}
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.xs, padding: Spacing.md, borderRadius: Radius.md },
  half: { flexBasis: '47%', flexGrow: 1 },
});
