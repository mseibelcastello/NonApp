import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { FormField, ReasonModal, Section } from '@/components/molecules';
import { setAppointmentState, type Appointment, type AppointmentState } from '@/db';
import { localDateTime } from '@/features/medications/logic';

import { AppointmentItem } from './appointment-item';
import { MISSED, missedResult } from './status';

export type AppointmentDetailProps = { appointment: Appointment; onChange: () => void; onEdit: () => void };

export function AppointmentDetail({ appointment: a, onChange, onEdit }: AppointmentDetailProps) {
  const db = useSQLiteContext();
  const [result, setResult] = useState(a.resultado ?? '');
  const [message, setMessage] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  async function change(state: AppointmentState, text: string | null, done: string) {
    try {
      await setAppointmentState(db, a.id, state, text);
      setMessage(done);
      onChange();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
  }

  const cancel = () =>
    Alert.alert('Cancelar turno', 'Queda en el historial como cancelado.', [
      { text: 'Volver', style: 'cancel' },
      { text: 'Cancelar turno', style: 'destructive', onPress: () => change('cancelado', null, 'Turno cancelado.') },
    ]);

  return (
    <>
      <AppointmentItem
        appointment={a}
        late={a.estado === 'pendiente' && a.fecha_hora < localDateTime(new Date())}
        onPress={onEdit}
      />
      {a.observacion ? <AppText>{a.observacion}</AppText> : null}
      {a.estado === 'cancelado' ? null : (
        <Section title={a.estado === 'realizado' ? 'Resultado' : '¿Fue al turno?'}>
          <FormField
            label="Qué dijo (opcional)"
            value={result}
            onChangeText={setResult}
            placeholder="Indicaciones, cambios de medicación..."
            multiline
          />
          <Button
            title={a.estado === 'realizado' ? 'Guardar resultado' : 'Asistió'}
            onPress={() => change('realizado', result.trim() || null, 'Guardado.')}
          />
          {a.estado === 'pendiente' ? (
            <Button title={MISSED} variant="secondary" onPress={() => setAsking(true)} />
          ) : null}
        </Section>
      )}
      {asking ? (
        <ReasonModal
          onCancel={() => setAsking(false)}
          onSave={(reason) => {
            setAsking(false);
            change('cancelado', missedResult(reason), 'Anotado.');
          }}
        />
      ) : null}
      {message ? <AppText>{message}</AppText> : null}
      <Button icon="edit" title="Cambiar fecha o profesional" variant="secondary" onPress={onEdit} />
      {a.estado === 'pendiente' ? <Button title="Cancelar turno" variant="danger" onPress={cancel} /> : null}
    </>
  );
}
