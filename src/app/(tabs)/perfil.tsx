import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Radius, Spacing } from '@/constants/theme';
import { getElder } from '@/db';
import { useAuth } from '@/features/auth';
import { addPastSamples } from '@/features/demo/sample';
import { ReminderSettings } from '@/features/reminders/reminder-settings';
import { age } from '@/features/elder/age';
import { SyncStatus } from '@/features/sync';
import { useFocusQuery } from '@/hooks/use-focus-query';
import { useTheme } from '@/hooks/use-theme';
import { isDemoMode } from '@/services/runtime';

export default function ProfileScreen() {
  const theme = useTheme();
  const { busy, signOut } = useAuth();
  const { db, data: elder, error } = useFocusQuery(getElder);

  if (!elder) return <FormTemplate><EmptyState message={error ?? 'Cargando...'} /></FormTemplate>;

  const initials = elder.nombre.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('');
  const rows = [
    ['DNI', String(elder.dni)],
    ['Nacimiento', elder.fecha_nacimiento.split('-').reverse().join('/')],
    ['Grupo sanguíneo', elder.grupo_sanguineo],
    ['Alergias', elder.alergias],
    ['Obra social', elder.obra_social],
    ['Centro de salud', elder.establecimiento_salud],
  ];

  return (
    <FormTemplate>
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <AppText variant="title" color="onPrimary">{initials}</AppText>
        </View>
        <AppText variant="title">{elder.nombre}</AppText>
        <AppText color="textSecondary">{age(elder.fecha_nacimiento, new Date())} años</AppText>
      </View>
      <View style={[styles.data, { backgroundColor: theme.surface }]}>
        {rows.map(([label, value]) => (
          <View key={label}>
            <AppText variant="small" color="textSecondary">{label}</AppText>
            <AppText>{value || 'Sin cargar'}</AppText>
          </View>
        ))}
      </View>
      <Button title="Editar datos" onPress={() => router.push('/ficha')} />
      <ReminderSettings />
      <SyncStatus />
      {isDemoMode ? (
        <Button
          title="Cargar turnos pasados de prueba"
          variant="secondary"
          onPress={() =>
            addPastSamples(db)
              .then(() => router.push('/turnos'))
              .catch((e: Error) => Alert.alert('No se pudo cargar', e.message))
          }
        />
      ) : null}
      {isDemoMode ? null : (
        <>
          <Button title="Copias anteriores" variant="secondary" onPress={() => router.push('/copias')} />
          <Button title="Cerrar sesión" variant="secondary" disabled={busy} onPress={signOut} />
        </>
      )}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: Spacing.xs },
  avatar: { width: 88, height: 88, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  data: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md },
});
