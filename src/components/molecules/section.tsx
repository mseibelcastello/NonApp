import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/atoms';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Agrupa campos de un mismo tema. Solo lleva borde, para que los campos sigan destacando. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { borderColor: theme.border }]}>
      <AppText variant="subtitle" color="primary">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.md, padding: Spacing.md, borderWidth: 1, borderRadius: Radius.md },
});
