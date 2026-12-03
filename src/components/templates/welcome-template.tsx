import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/atoms';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type WelcomeTemplateProps = { title: string; message: string; children?: ReactNode };

/** Pantalla centrada y sin encabezado, para la bienvenida y el inicio de sesión. */
export function WelcomeTemplate({ title, message, children }: WelcomeTemplateProps) {
  const theme = useTheme();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <AppText variant="title" style={styles.centered}>
        {title}
      </AppText>
      <AppText color="textSecondary" style={styles.centered}>
        {message}
      </AppText>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', gap: Spacing.md, padding: Spacing.xl },
  centered: { textAlign: 'center' },
});
