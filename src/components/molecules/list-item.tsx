import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/atoms';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ListItemProps = {
  title: string;
  subtitle?: string;
  /** Contenido a la derecha, por ejemplo un botón. */
  trailing?: ReactNode;
  onPress?: () => void;
  /** Colorea el elemento según su estado. El subtítulo tiene que decirlo también. */
  tone?: 'late' | 'waiting' | 'done';
};

export function ListItem({ title, subtitle, trailing, onPress, tone }: ListItemProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.item,
        { backgroundColor: theme.surface },
        tone && [styles.toned, { backgroundColor: theme[`${tone}Soft`], borderLeftColor: theme[tone] }],
      ]}>
      {/* El área táctil no envuelve a `trailing`, para no anidar botones. */}
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [styles.content, pressed && styles.pressed]}>
        <AppText>{title}</AppText>
        {subtitle ? (
          <AppText variant="small" color="textSecondary">
            {subtitle}
          </AppText>
        ) : null}
      </Pressable>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.md,
  },
  toned: { borderLeftWidth: 8 },
  content: {
    flex: 1,
    minHeight: TouchTarget,
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
    gap: Spacing.xs,
  },
  pressed: { opacity: 0.6 },
});
