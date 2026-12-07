import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { AppText, Button } from '@/components/atoms';
import { DateField, ObservationField, Select, TimeField } from '@/components/molecules';
import { Form } from '@/components/organisms';
import { saveAppointment, type Appointment, type Professional } from '@/db';
import { parseDate } from '@/features/elder/form';
import { parseTimes } from '@/features/medications/logic';

export type AppointmentFormProps = {
  appointment: Appointment | null;
  professionals: Professional[];
  /** Ya elegido cuando se agenda desde la tarjeta del profesional. */
  initialProfessional?: string;
  onSaved: () => void;
  onNewProfessional: () => void;
};

export function AppointmentForm({ appointment: a, professionals, initialProfessional, onSaved, onNewProfessional }: AppointmentFormProps) {
  const db = useSQLiteContext();
  const [professional, setProfessional] = useState(a ? String(a.profesional_id) : (initialProfessional ?? ''));
  const [date, setDate] = useState(a ? a.fecha_hora.slice(0, 10).split('-').reverse().join('/') : '');
  const [time, setTime] = useState(a ? a.fecha_hora.slice(11) : '');
  const [note, setNote] = useState(a?.observacion ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const chosen = professionals.find((p) => String(p.id) === professional);

  async function save() {
    // Un turno puede ser futuro, a diferencia de una fecha de nacimiento.
    const day = parseDate(date, new Date(2100, 0, 1));
    const hour = parseTimes(time);
    if (!chosen) return setError('Elegí el profesional.');
    if (!day || hour?.length !== 1) return setError('Revisá la fecha y la hora.');
    setBusy(true);
    try {
      await saveAppointment(db, a?.id ?? null, {
        profesional_id: chosen.id,
        fecha_hora: `${day}T${hour[0]}`,
        observacion: note.trim() || null,
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
      setBusy(false);
    }
  }

  return (
    <Form onSubmit={save} submitDisabled={busy}>
      <Select
        label="Profesional"
        options={professionals.map((p) => ({
          value: String(p.id),
          label: [p.nombre, p.especialidad].filter(Boolean).join(' · '),
        }))}
        selected={professional}
        onSelect={setProfessional}
      />
      <Button title="Agregar un profesional" variant="secondary" onPress={onNewProfessional} />
      {chosen?.establecimiento_atencion ? (
        <AppText color="textSecondary">Lugar: {chosen.establecimiento_atencion}</AppText>
      ) : null}
      <DateField label="Fecha" value={date} onChange={setDate} />
      <TimeField label="Hora" value={time} onChange={setTime} />
      <ObservationField value={note} onChangeText={setNote} />
      {error ? <AppText color="danger">{error}</AppText> : null}
    </Form>
  );
}
