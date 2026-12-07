import { View, StyleSheet } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { Spacing } from '@/constants/theme';

import { useSync } from './sync-context';

export function SyncStatus() {
  const { status, syncedAt, error, syncNow } = useSync();
  const label = {
    syncing: 'Sincronizando...',
    synced: 'Guardado en Drive',
    pending: 'Cambios pendientes de subir',
    conflict: '',
    'other-device': '',
    demo: 'Modo prueba: los datos no se suben a Drive',
  }[status];

  return (
    <View style={styles.container}>
      <AppText variant="subtitle">{label}</AppText>
      {syncedAt ? (
        <AppText variant="small" color="textSecondary">
          Última sincronización: {new Date(syncedAt).toLocaleString('es-AR')}
        </AppText>
      ) : null}
      {error ? (
        <AppText variant="small" color="danger">
          {error}
        </AppText>
      ) : null}
      {status === 'demo' ? null : (
        <Button title="Sincronizar ahora" disabled={status === 'syncing'} onPress={syncNow} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
});
