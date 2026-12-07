import { Alert, Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/atoms';
import { TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { call } from '@/services/call';

/** Llama al número cargado; sin permiso, abre el marcador. */
export function CallButton({ phone, name }: { phone: string; name: string }) {
  const theme = useTheme();
  const digits = phone.replace(/\D/g, '');
  // Los guardados con código de país llevan "+".
  const number = digits.startsWith('54') && digits.length > 10 ? `+${digits}` : digits;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Llamar a ${name}`}
      onPress={() =>
        call(number).catch(() => Alert.alert('No se pudo llamar', number))
      }
      style={({ pressed }) => [styles.button, { backgroundColor: theme.primary, opacity: pressed ? 0.7 : 1 }]}>
      <Icon name="phone" color="onPrimary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: TouchTarget,
    height: TouchTarget,
    borderRadius: TouchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
