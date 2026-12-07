import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type SelectProps = {
  label: string;
  options: readonly { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
};

/** Desplegable: muestra lo elegido y abre la lista de opciones. */
export function Select({ label, options, selected, onSelect }: SelectProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === selected);

  return (
    <View style={styles.group}>
      <AppText variant="small" color="textSecondary">{label}</AppText>
      <Button title={`${current?.label ?? 'Elegir'} ▾`} variant="secondary" onPress={() => setOpen(true)} />
      {open ? (
        <Modal animationType="slide" onRequestClose={() => setOpen(false)}>
          <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.list}>
            <AppText variant="subtitle">{label}</AppText>
            {options.map((option) => (
              <View key={option.value}>
                <Button
                  title={option.label}
                  variant={option.value === selected ? 'primary' : 'secondary'}
                  onPress={() => {
                    onSelect(option.value);
                    setOpen(false);
                  }}
                />
              </View>
            ))}
          </ScrollView>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.xs },
  list: { gap: Spacing.sm, padding: Spacing.lg, paddingTop: Spacing.xl * 2 },
});
