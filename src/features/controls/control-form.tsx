import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { DateField, FormField, ObservationField, TimeField } from '@/components/molecules';
import { Form } from '@/components/organisms';
import { Spacing } from '@/constants/theme';
import { deleteControl, saveControl, type Control, type ControlType } from '@/db';
import { parseDate } from '@/features/elder/form';
import { localDateTime, parseTimes } from '@/features/medications/logic';

import { formatValue, formatWhen, KINDS, readControl } from './logic';

export type ControlFormProps = { type: ControlType; control: Control | null; onDone: () => void };

export function ControlForm({ type, control: c, onDone }: ControlFormProps) {
  const db = useSQLiteContext();
  const [value, setValue] = useState(c ? String(c.valor) : '');
  const [second, setSecond] = useState(c?.valor_secundario ? String(c.valor_secundario) : '');
  const [pulse, setPulse] = useState(c?.pulso ? String(c.pulso) : '');
  /** Solo se pide la fecha y la hora para anotar algo anterior. */
  const [manual, setManual] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [note, setNote] = useState(c?.observacion ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const preview = readControl(type, { value, second, pulse: '' });

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
      setBusy(false);
    }
  }

  function save() {
    const result = readControl(type, { value, second, pulse });
    if (typeof result === 'string') return setError(result);
    // Lo que quede vacío se completa con lo que ya tenía el registro o con el momento actual.
    const now = localDateTime(new Date());
    const current = c?.fecha_hora ?? now;
    const day = manual && date ? parseDate(date) : current.slice(0, 10);
    const hour = manual && time.trim() ? parseTimes(time) : [current.slice(11)];
    if (!day || hour?.length !== 1) return setError('Revisá la fecha y la hora.');
    if (`${day}T${hour[0]}` > now) return setError('Esa fecha y hora todavía no pasó.');
    run(() =>
      saveControl(db, c?.id ?? null, {
        ...result,
        tipo: type,
        fecha_hora: `${day}T${hour[0]}`,
        unidad: KINDS[type].unit,
        observacion: note.trim() || null,
      }),
    );
  }

  const remove = () =>
    Alert.alert('Borrar registro', 'No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: () => run(() => deleteControl(db, c!.id)) },
    ]);

  return (
    <>
      <Form onSubmit={save} submitLabel={c ? 'Guardar cambios' : 'Guardar'} submitDisabled={busy}>
        {type === 'presion' ? (
          <>
            <View style={styles.pair}>
              <View style={styles.half}>
                <FormField label="Máxima (120 o 12)" value={value} onChangeText={setValue} keyboardType="decimal-pad" />
              </View>
              <View style={styles.half}>
                <FormField label="Mínima (80 u 8)" value={second} onChangeText={setSecond} keyboardType="decimal-pad" />
              </View>
            </View>
            {typeof preview === 'string' ? null : (
              <AppText variant="subtitle" color="primary">Se guarda {formatValue(preview)}</AppText>
            )}
            <FormField label="Pulsaciones por minuto" value={pulse} onChangeText={setPulse} keyboardType="number-pad" />
          </>
        ) : (
          <FormField
            label={`${KINDS[type].label} en ${KINDS[type].unit}`}
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
          />
        )}
        {manual ? (
          <>
            <DateField label="Fecha" value={date} onChange={setDate} />
            <TimeField label="Hora" value={time} onChange={setTime} />
            <Button
              title={c ? 'No cambiar fecha y hora' : 'Usar la fecha y hora actual'}
              variant="secondary"
              onPress={() => setManual(false)}
            />
          </>
        ) : (
          <>
            <AppText color="textSecondary">
              {c ? `Registrado el ${formatWhen(c.fecha_hora)}` : 'Se guarda con la fecha y hora actual.'}
            </AppText>
            <Button
              title={c ? 'Cambiar fecha y hora' : 'Registrar fecha y hora anterior'}
              variant="secondary"
              onPress={() => {
                // Se parte del momento que tiene el registro, o del actual.
                const from = c?.fecha_hora ?? localDateTime(new Date());
                setDate(from.slice(0, 10).split('-').reverse().join('/'));
                setTime(from.slice(11));
                setManual(true);
              }}
            />
          </>
        )}
        <ObservationField value={note} onChangeText={setNote} />
        {error ? <AppText color="danger">{error}</AppText> : null}
      </Form>
      {c ? <Button title="Borrar registro" variant="danger" disabled={busy} onPress={remove} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: Spacing.sm },
  half: { flex: 1 },
});
