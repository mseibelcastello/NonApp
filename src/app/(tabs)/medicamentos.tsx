import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { BarcodeScanner } from '@/components/organisms';
import { ListTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { findByBarcode } from '@/db';
import { describeFrequency } from '@/features/medications/logic';
import { MedicationItem } from '@/features/medications/medication-item';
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
      <FlatList
        data={data ?? []}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState message={error ?? 'Todavía no hay medicamentos.'} />}
        renderItem={({ item: m }) => {
          const finished = m.status?.kind === 'finished';
          return (
            <MedicationItem
              name={m.nombre}
              detail={`${m.dosis_toma} ${m.unidad} · ${describeFrequency(m.horas?.split(' · ') ?? [], m.intervalo_dias, m.dias_semana)}`}
              stock={m.stock_actual}
              unit={m.unidad}
              inactive={!m.activo ? 'Suspendido' : finished ? 'Tratamiento terminado' : undefined}
              warning={m.activo && !finished ? (describeStatus(m.status) ?? undefined) : undefined}
              onPress={() => router.push({ pathname: '/medicamento', params: { id: m.id } })}
            />
          );
        }}
      />
    </ListTemplate>
  );
}

const styles = StyleSheet.create({
  scan: { gap: Spacing.sm, padding: Spacing.md },
  list: { gap: Spacing.sm, paddingHorizontal: Spacing.md },
});
