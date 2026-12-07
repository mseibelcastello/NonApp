import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { BarcodeScanner, ItemList } from '@/components/organisms';
import { ListTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { findByBarcode } from '@/db';
import { describeStatus, loadWithStatus } from '@/features/medications/summary';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function MedicationsScreen() {
  const { data, error } = useFocusQuery(loadWithStatus);
  const db = useSQLiteContext();
  const [scanning, setScanning] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function openScanned(code: string) {
    setScanning(false);
    setFailure(null);
    try {
      const found = await findByBarcode(db, code);
      if (found) router.push({ pathname: '/stock', params: { id: found.id, accion: 'compra' } });
      else router.push({ pathname: '/editar-medicamento', params: { code } });
    } catch {
      setFailure('No se pudo buscar la caja.');
    }
  }

  return (
    <ListTemplate actionLabel="Agregar medicamento" onAction={() => router.push('/editar-medicamento')}>
      <View style={styles.scan}>
        <Button title="Escanear una compra" variant="secondary" onPress={() => setScanning(true)} />
        {failure ? <AppText color="danger">{failure}</AppText> : null}
      </View>
      {scanning ? <BarcodeScanner onScanned={openScanned} onClose={() => setScanning(false)} /> : null}
      <ItemList
        emptyMessage={error ?? 'Todavía no hay medicamentos.'}
        items={(data ?? []).map((m) => ({
          id: String(m.id),
          tone: m.status?.kind === 'low' || m.status?.kind === 'short' ? ('late' as const) : undefined,
          title: m.activo ? m.nombre : `${m.nombre} (suspendido)`,
          subtitle: [`Stock: ${m.stock_actual} ${m.unidad}`, describeStatus(m.status)].filter(Boolean).join(' · '),
          onPress: () => router.push({ pathname: '/medicamento', params: { id: m.id } }),
        }))}
      />
    </ListTemplate>
  );
}

const styles = StyleSheet.create({
  scan: { gap: Spacing.sm, padding: Spacing.md },
});
