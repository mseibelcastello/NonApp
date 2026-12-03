import { useSQLiteContext } from 'expo-sqlite';
import { useState, type ReactNode } from 'react';

import { AppText } from '@/components/atoms';
import { ChipGroup, FormField, ObservationField } from '@/components/molecules';
import { Form } from '@/components/organisms';
import { FormTemplate } from '@/components/templates';
import { saveMedication, type Medication } from '@/db';

import { localDateTime, parseAmount, parseTimes, WEEK_DAYS } from './logic';

type Day = (typeof WEEK_DAYS)[number]['value'];

export type MedicationFormProps = {
  medication: Medication | null;
  schedules: { hora: string; dias_semana: string }[];
  onSaved: () => void;
  children?: ReactNode;
};

export function MedicationForm({ medication: m, schedules, onSaved, children }: MedicationFormProps) {
  const db = useSQLiteContext();
  const [name, setName] = useState(m?.nombre ?? '');
  const [dose, setDose] = useState(m ? String(m.dosis_toma) : '1');
  const [unit, setUnit] = useState(m?.unidad ?? 'comprimidos');
  const [times, setTimes] = useState(schedules.map((s) => s.hora).join(', '));
  const [days, setDays] = useState<Day[]>(
    (schedules[0]?.dias_semana.split(',') as Day[]) ?? WEEK_DAYS.map((d) => d.value),
  );
  const [stock, setStock] = useState('');
  const [minimum, setMinimum] = useState(m ? String(m.stock_minimo) : '');
  const [perBox, setPerBox] = useState(m?.unidades_por_caja ? String(m.unidades_por_caja) : '');
  const [active, setActive] = useState(m ? String(m.activo) : '1');
  const [note, setNote] = useState(m?.observacion ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const amount = parseAmount(dose);
    const hours = parseTimes(times);
    const initial = parseAmount(stock || '0');
    const min = parseAmount(minimum || '0');
    const box = perBox.trim() ? parseAmount(perBox) : null;
    if (!name.trim() || !unit.trim()) return setError('Completá el nombre y la unidad.');
    if (!amount) return setError('La dosis tiene que ser mayor que cero.');
    if (hours === null) return setError('Revisá los horarios. Ejemplo: 8, 14:30, 20');
    if (hours.length > 0 && days.length === 0) return setError('Elegí al menos un día.');
    if (initial === null || min === null || (perBox.trim() && !box)) return setError('Revisá las cantidades.');

    setBusy(true);
    try {
      await saveMedication(
        db,
        m?.id ?? null,
        {
          nombre: name.trim(),
          dosis_toma: amount,
          unidad: unit.trim(),
          unidades_por_caja: box,
          stock_minimo: min,
          activo: Number(active),
          observacion: note.trim() || null,
        },
        { times: hours, days },
        initial,
        localDateTime(new Date()),
      );
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
      setBusy(false);
    }
  }

  const toggle = (day: Day) =>
    setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]));

  return (
    <FormTemplate>
      {children}
      <Form onSubmit={save} submitDisabled={busy}>
        <FormField label="Nombre" value={name} onChangeText={setName} />
        <FormField label="Dosis por toma (ej. 1 o 1/2)" value={dose} onChangeText={setDose} />
        <FormField label="Unidad" value={unit} onChangeText={setUnit} />
        <FormField label="Horarios, separados por coma" placeholder="8, 20:30" value={times} onChangeText={setTimes} />
        <ChipGroup label="Días" options={WEEK_DAYS} selected={days} onToggle={toggle} />
        {m ? null : <FormField label="Cantidad disponible" value={stock} onChangeText={setStock} keyboardType="decimal-pad" />}
        <FormField label="Avisar cuando queden" value={minimum} onChangeText={setMinimum} keyboardType="decimal-pad" />
        <FormField label="Unidades por caja (opcional)" value={perBox} onChangeText={setPerBox} keyboardType="decimal-pad" />
        {m ? (
          <ChipGroup
            label="Estado"
            options={[{ value: '1', label: 'Activo' }, { value: '0', label: 'Suspendido' }]}
            selected={[active as '0' | '1']}
            onToggle={setActive}
          />
        ) : null}
        <ObservationField value={note} onChangeText={setNote} />
        {error ? <AppText color="danger">{error}</AppText> : null}
      </Form>
    </FormTemplate>
  );
}
