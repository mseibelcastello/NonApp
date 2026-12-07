import Picker from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, type IconName } from '@/components/atoms';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Calendar } from './calendar';

export type PickerFieldProps = {
  label: string;
  /** Lo elegido, ya escrito; vacío si no hay nada. */
  text: string;
  icon: IconName;
  mode: 'date' | 'time';
  /** Dónde se abre el selector. */
  initial: Date;
  onPick: (date: Date) => void;
};

/** Un campo que abre el calendario o el reloj del celular. */
export function PickerField({ label, text, icon, mode, initial, onPick }: PickerFieldProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.group}>
      <AppText variant="small" color="textSecondary">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={[styles.field, { borderColor: theme.border, backgroundColor: theme.background }]}>
        <AppText variant="subtitle" color={text ? 'text' : 'textSecondary'}>
          {text || (mode === 'date' ? 'Elegir fecha' : 'Elegir hora')}
        </AppText>
        <Icon name={icon} size={28} color="primary" />
      </Pressable>
      {open && mode === 'date' ? (
        <Calendar
          selected={text ? initial : null}
          onClose={() => setOpen(false)}
          onPick={(date) => {
            setOpen(false);
            onPick(date);
          }}
        />
      ) : null}
      {open && mode === 'time' ? (
        <Picker
          value={initial}
          mode="time"
          is24Hour
          presentation="dialog"
          accentColor={theme.primary}
          onValueChange={(_, date) => {
            // En iOS el selector queda a la vista mientras se ajusta.
            if (Platform.OS === 'android') setOpen(false);
            onPick(date);
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.xs },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TouchTarget,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.sm,
  },
});
