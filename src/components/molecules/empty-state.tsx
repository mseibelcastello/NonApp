import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { Spacing } from '@/constants/theme';

export type EmptyStateProps = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <AppText color="textSecondary" style={styles.message}>
        {message}
      </AppText>
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: Spacing.md, padding: Spacing.xl },
  message: { textAlign: 'center' },
});
