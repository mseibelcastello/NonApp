import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ScreenTemplate } from './screen-template';

/** Pantalla con desplazamiento que deja lugar al teclado. */
export function FormTemplate({ children }: { children: ReactNode }) {
  return (
    <ScreenTemplate>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: Spacing.md, padding: Spacing.md },
});
