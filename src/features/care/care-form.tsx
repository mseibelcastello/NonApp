import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { ChipGroup, FormField, ObservationField, Select, TimeField } from '@/components/molecules';
import { Form } from '@/components/organisms';
import { deleteCare, saveCare, type Care, type Center } from '@/db';
import { localDateTime, WEEK_DAYS } from '@/features/medications/logic';

type Day = (typeof WEEK_DAYS)[number]['value'];

export type CareFormProps = {
  care: Care | null;
  centers: Center[];
  onNewCenter: () => void;
  onSaved: () => void;
  onDeleted: () => void;
};

export function CareForm({ care: c, centers, onNewCenter, onSaved, onDeleted }: CareFormProps) {
  const db = useSQLiteContext();
  const [type, setType] = useState(c?.tipo ?? 'Kinesiología');
  const [center, setCenter] = useState(c ? String(c.centro_id) : '');
  const [days, setDays] = useState<Day[]>((c?.dias_semana?.split(',') as Day[]) ?? []);
  const [time, setTime] = useState(c?.hora ?? '');
  const [sessions, setSessions] = useState(c?.sesiones_autorizadas != null ? String(c.sesiones_autorizadas) : '');
  const [note, setNote] = useState(c?.observacion ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, done: () => void) {
    setBusy(true);
    try {
      await action();
      done();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
      setBusy(false);
    }
  }

  function save() {
    const total = sessions.trim() ? Number(sessions) : null;
    if (!type.trim()) return setError('Escribí qué atención es.');
    if (!center) return setError('Elegí el centro.');
    if (total !== null && !(Number.isInteger(total) && total > 0)) return setError('Revisá las sesiones autorizadas.');
    run(
      () =>
        saveCare(db, c?.id ?? null, {
          centro_id: Number(center),
          tipo: type.trim(),
          dias_semana: days.length ? [...days].sort().join(',') : null,
          hora: time || null,
          sesiones_autorizadas: total,
          observacion: note.trim() || null,
        }, localDateTime(new Date())),
      onSaved,
    );
  }

  const remove = () =>
    Alert.alert('Borrar atención', 'Se borran también sus sesiones. No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: () => run(() => deleteCare(db, c!.id), onDeleted) },
    ]);

  const toggle = (day: Day) =>
    setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]));

  return (
    <>
      <Form onSubmit={save} submitLabel={c ? 'Guardar cambios' : 'Guardar'} submitDisabled={busy}>
        <FormField label="Qué atención es" value={type} onChangeText={setType} />
        <Select
          label="Centro donde se hace"
          options={centers.map((x) => ({ value: String(x.id), label: x.nombre }))}
          selected={center}
          onSelect={setCenter}
        />
        <Button title="Agregar un centro" variant="secondary" onPress={onNewCenter} />
        <ChipGroup label="Qué días (opcional)" options={WEEK_DAYS} selected={days} onToggle={toggle} singleRow />
        <TimeField label="Hora (opcional)" value={time} onChange={setTime} />
        <FormField
          label="Sesiones autorizadas (opcional)"
          value={sessions}
          onChangeText={setSessions}
          keyboardType="number-pad"
        />
        <ObservationField value={note} onChangeText={setNote} />
        {error ? <AppText color="danger">{error}</AppText> : null}
      </Form>
      {c ? <Button title="Borrar atención" variant="danger" disabled={busy} onPress={remove} /> : null}
    </>
  );
}
