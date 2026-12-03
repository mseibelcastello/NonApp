import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/atoms';
import { Spacing } from '@/constants/theme';

export type FormProps = {
  children: ReactNode;
  submitLabel?: string;
  submitDisabled?: boolean;
  onSubmit: () => void;
};

export function Form({ children, submitLabel = 'Guardar', submitDisabled, onSubmit }: FormProps) {
  return (
    <View style={styles.form}>
      {children}
      <Button title={submitLabel} disabled={submitDisabled} onPress={onSubmit} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.md },
});
