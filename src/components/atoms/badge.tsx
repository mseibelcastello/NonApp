import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppText } from './app-text';

/** Estado bien visible: fondo lleno y letra grande. */
export function Badge({ label, tone }: { label: string; tone: 'late' | 'waiting' | 'done' }) {
  const theme = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: theme[tone] }]}>
      <AppText variant="subtitle" color="background">{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },
});
