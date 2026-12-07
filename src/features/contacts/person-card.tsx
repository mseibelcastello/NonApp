import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { CallButton } from '@/components/molecules';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { sendWhatsApp } from '@/services/whatsapp';

import { formatPhone, normalizePhone } from './phone';

export type PersonCardProps = {
  name: string;
  role: string | null;
  phone: string | null;
  place: string | null;
  onEdit: () => void;
};

export function PersonCard({ name, role, phone, place, onEdit }: PersonCardProps) {
  const theme = useTheme();
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('');

  return (
    <>
      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <AppText variant="title" color="onPrimary">{initials}</AppText>
        </View>
        <AppText variant="title" style={styles.center}>{name}</AppText>
        {role ? <AppText variant="subtitle" color="textSecondary">{role}</AppText> : null}
        {place ? <AppText style={styles.center}>{place}</AppText> : null}
        <View style={styles.phone}>
          <AppText variant="subtitle">{phone ? formatPhone(phone) : 'Sin teléfono'}</AppText>
          {phone ? <CallButton phone={phone} name={name} /> : null}
        </View>
      </View>
      {phone ? (
        <Button
          icon="chat"
          title="Escribir por WhatsApp"
          onPress={() =>
            sendWhatsApp('', normalizePhone(phone) || phone).catch(() => Alert.alert('No se pudo abrir WhatsApp'))
          }
        />
      ) : null}
      <Button icon="edit" title="Editar" variant="secondary" onPress={onEdit} />
    </>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md },
  avatar: { width: 80, height: 80, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  phone: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
