import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { FormField, ObservationField } from '@/components/molecules';
import { Spacing } from '@/constants/theme';
import { countStock, recordTake, restock, type Medication } from '@/db';

import { localDateTime, parseAmount } from './logic';

export function StockPanel({ medication: m, onChange }: { medication: Medication; onChange: () => void }) {
  const db = useSQLiteContext();
  const [quantity, setQuantity] = useState(m.unidades_por_caja ? String(m.unidades_por_caja) : '');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: (amount: number, now: string) => Promise<string>) {
    const amount = parseAmount(quantity);
    if (amount === null) return setMessage('Ingresá una cantidad.');
    setBusy(true);
    try {
      setMessage(await action(amount, localDateTime(new Date())));
      setNote('');
      onChange();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
    setBusy(false);
  }

  const observation = note.trim() || null;

  const extraTake = () =>
    Alert.alert('Toma en exceso', `Se registrará una toma extra de ${m.dosis_toma} ${m.unidad}.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Registrar',
        onPress: async () => {
          try {
            await recordTake(db, {
              medicationId: m.id,
              scheduleId: null,
              scheduledFor: null,
              state: 'exceso',
              amount: m.dosis_toma,
              note: observation,
              now: localDateTime(new Date()),
            });
            setMessage('Toma en exceso registrada.');
            onChange();
          } catch (e) {
            setMessage(e instanceof Error ? e.message : 'No se pudo guardar.');
          }
        },
      },
    ]);

  return (
    <View style={styles.panel}>
      <AppText variant="subtitle">
        Stock: {m.stock_actual} {m.unidad}
      </AppText>
      <FormField label="Cantidad" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
      <ObservationField value={note} onChangeText={setNote} />
      <Button
        title="Sumar compra"
        disabled={busy}
        onPress={() =>
          run(async (amount, now) => {
            if (amount === 0) return 'La cantidad tiene que ser mayor que cero.';
            await restock(db, m.id, amount, observation, now);
            return `Se sumaron ${amount}.`;
          })
        }
      />
      <Button
        title="Es lo que conté"
        variant="secondary"
        disabled={busy}
        onPress={() =>
          run(async (amount, now) => {
            const difference = await countStock(db, m.id, amount, observation, now);
            if (difference === 0) return 'El stock coincide.';
            return difference < 0 ? `Faltaban ${-difference}. Stock ajustado.` : `Sobraban ${difference}. Stock ajustado.`;
          })
        }
      />
      <Button title="Registrar toma en exceso" variant="danger" disabled={busy} onPress={extraTake} />
      {message ? <AppText>{message}</AppText> : null}
      <AppText variant="subtitle">Datos del medicamento</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: Spacing.sm },
});
