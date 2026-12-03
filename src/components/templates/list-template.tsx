import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/atoms';
import { Spacing } from '@/constants/theme';

import { ScreenTemplate } from './screen-template';

export type ListTemplateProps = {
  /** La lista, normalmente un `ItemList`. */
  children: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
};

export function ListTemplate({ children, actionLabel, onAction }: ListTemplateProps) {
  return (
    <ScreenTemplate>
      <View style={styles.list}>{children}</View>
      {actionLabel && onAction ? (
        <View style={styles.footer}>
          <Button title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  footer: { padding: Spacing.md },
});
