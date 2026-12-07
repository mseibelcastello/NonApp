import { Platform, StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { FontSize, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type InputProps = TextInputProps & { invalid?: boolean };

/** Campo de texto. Con `multiline` funciona como área de texto. */
export function Input({ invalid, multiline, style, keyboardType, ...rest }: InputProps) {
  const theme = useTheme();
  return (
    <TextInput
      multiline={multiline}
      // El teclado decimal de Android no siempre deja escribir la coma; el de teléfono sí.
      keyboardType={Platform.OS === 'android' && keyboardType === 'decimal-pad' ? 'phone-pad' : keyboardType}
      placeholderTextColor={theme.textSecondary}
      style={[
        styles.input,
        multiline && styles.multiline,
        {
          color: theme.text,
          backgroundColor: theme.background,
          borderColor: invalid ? theme.danger : theme.border,
        },
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: TouchTarget,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: FontSize.body,
  },
  multiline: { minHeight: 112, textAlignVertical: 'top' },
});
