import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { DateField, ObservationField, ReasonModal, TimeField } from '@/components/molecules';
import { Form } from '@/components/organisms';
import { deleteSession, saveSession, type Session, type SessionState } from '@/db';
import { parseDate } from '@/features/elder/form';
import { localDateTime } from '@/features/medications/logic';

import { SESSION_LABELS } from './logic';

const OPTIONS = (['realizada', 'ausente', 'cancelada'] as const).map((value) => ({
  value: value as SessionState,
  label: SESSION_LABELS[value],
}));

export type SessionFormProps = { careId: number; session: Session | null; onDone: () => void };

export function SessionForm({ careId, session: s, onDone }: SessionFormProps) {
  const db = useSQLiteContext();
  const [state, setState] = useState<SessionState>(s?.estado ?? 'realizada');
  const [from] = useState(() => s?.fecha_hora ?? localDateTime(new Date()));
  const [date, setDate] = useState(from.slice(0, 10).split('-').reverse().join('/'));
  const [time, setTime] = useState(from.slice(11));
  const [note, setNote] = useState(s?.observacion ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);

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
    const day = parseDate(date, new Date(2100, 0, 1));
    if (!day) return setError('Revisá la fecha.');
    run(() =>
      saveSession(db, s?.id ?? null, {
        atencion_id: careId,
        fecha_hora: `${day}T${time}`,
        estado: state,
        observacion: note.trim() || null,
      }),
    );
  }

  const remove = () =>
    Alert.alert('Borrar sesión', 'No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: () => run(() => deleteSession(db, s!.id)) },
    ]);

  return (
    <>
      <Form onSubmit={save} submitLabel={s ? 'Guardar cambios' : 'Guardar'} submitDisabled={busy}>
        <AppText variant="subtitle">Qué pasó</AppText>
        {OPTIONS.map((o) => (
          <Button
            key={o.value}
            title={state === o.value ? `✓ ${o.label}` : o.label}
            variant={state === o.value ? 'primary' : 'secondary'}
            accessibilityState={{ selected: state === o.value }}
            onPress={() => (o.value === 'ausente' ? setAsking(true) : setState(o.value))}
          />
        ))}
        <AppText color="textSecondary">Solo “Asistió” descuenta una sesión.</AppText>
        <DateField label="Fecha" value={date} onChange={setDate} />
        <TimeField label="Hora" value={time} onChange={setTime} />
        {asking ? (
          <ReasonModal
            onCancel={() => setAsking(false)}
            onSave={(reason) => {
              setAsking(false);
              setState('ausente');
              if (reason) setNote(reason);
            }}
          />
        ) : null}
        <ObservationField value={note} onChangeText={setNote} />
        {error ? <AppText color="danger">{error}</AppText> : null}
      </Form>
      {s ? <Button title="Borrar sesión" variant="danger" disabled={busy} onPress={remove} /> : null}
    </>
  );
}
