import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { FormField, ObservationField } from '@/components/molecules';
import { Form } from '@/components/organisms';
import { countStock, recordTake, restock, type Medication } from '@/db';

import { localDateTime, parseAmount } from './logic';

export type StockAction = 'compra' | 'conteo' | 'exceso';

export type StockFormProps = {
  medication: Medication;
  action: StockAction;
  onDone: () => void;
  onError: (message: string | null) => void;
};

const LABELS: Record<StockAction, { field: string; submit: string }> = {
  compra: { field: 'Cuántas unidades compraste', submit: 'Sumar al stock' },
  conteo: { field: 'Cuántas unidades contaste', submit: 'Guardar conteo' },
  exceso: { field: 'Cuántas unidades tomó de más', submit: 'Registrar' },
};

export function StockForm({ medication: m, action, onDone, onError }: StockFormProps) {
  const db = useSQLiteContext();
  const initial = action === 'compra' ? m.unidades_por_caja : action === 'exceso' ? m.dosis_toma : null;
  const [quantity, setQuantity] = useState(initial ? String(initial) : '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    const amount = parseAmount(quantity);
    if (amount === null || (action !== 'conteo' && amount === 0)) return onError('Revisá la cantidad.');
    const observation = note.trim() || null;
    const now = localDateTime(new Date());
    setBusy(true);
    onError(null);
    try {
      if (action === 'compra') await restock(db, m.id, amount, observation, now);
      else if (action === 'conteo') await countStock(db, m.id, amount, observation, now);
      else {
        await recordTake(db, {
          medicationId: m.id,
          scheduleId: null,
          scheduledFor: null,
          state: 'exceso',
          amount,
          note: observation,
          now,
        });
      }
      onDone();
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo guardar.');
      setBusy(false);
    }
  }

  return (
    <Form onSubmit={save} submitLabel={LABELS[action].submit} submitDisabled={busy}>
      <FormField label={LABELS[action].field} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
      <ObservationField value={note} onChangeText={setNote} />
    </Form>
  );
}
