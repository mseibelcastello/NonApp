import { StyleSheet, View } from 'react-native';

import { AppText, Input, type InputProps } from '@/components/atoms';
import { Spacing } from '@/constants/theme';

export type FormFieldProps = Omit<InputProps, 'invalid'> & {
  label: string;
  error?: string;
};

export function FormField({ label, error, ...inputProps }: FormFieldProps) {
  return (
    <View style={styles.field}>
      <AppText variant="small" color="textSecondary">
        {label}
      </AppText>
      <Input accessibilityLabel={label} invalid={!!error} {...inputProps} />
      {error ? (
        <AppText variant="small" color="danger">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.xs },
});
