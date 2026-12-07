import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { AppText, Button } from '@/components/atoms';
import { ChipGroup, FormField, ObservationField, Select } from '@/components/molecules';
import { BarcodeScanner, Form } from '@/components/organisms';
import { FormTemplate } from '@/components/templates';
import { maskDate, parseDate } from '@/features/elder/form';
import { findByBarcode, saveMedication, type Medication } from '@/db';

import { localDate, localDateTime, parseAmount, scheduleTimes, toSchedule, WEEK_DAYS } from './logic';
import { ScheduleField } from './schedule-field';
import { addDays, daysBetween } from './treatment';
import { typeOptions } from './units';

type Day = (typeof WEEK_DAYS)[number]['value'];

export type MedicationFormProps = {
  medication: Medication | null;
  /** Código escaneado antes de entrar, para un medicamento nuevo. */
  initialCode?: string;
  schedules: { hora: string; dias_semana: string }[];
  onSaved: () => void;
};

export function MedicationForm({ medication: m, initialCode, schedules, onSaved }: MedicationFormProps) {
  const db = useSQLiteContext();
  const [name, setName] = useState(m?.nombre ?? '');
  const [dose, setDose] = useState(m ? String(m.dosis_toma) : '1');
  const [unit, setUnit] = useState(m?.unidad ?? 'comprimidos');
  const [schedule, setSchedule] = useState(() => toSchedule(schedules.map((s) => s.hora), m?.intervalo_dias));
  const [days, setDays] = useState<Day[]>(
    (schedules[0]?.dias_semana.split(',') as Day[]) ?? WEEK_DAYS.map((d) => d.value),
  );
  const [onlySomeDays, setOnlySomeDays] = useState(days.length < WEEK_DAYS.length);
  const [start, setStart] = useState(() => (m?.fecha_inicio ?? localDate(new Date())).split('-').reverse().join('/'));
  const [duration, setDuration] = useState<'always' | 'days' | 'box'>(
    m?.hasta_terminar ? 'box' : m?.fecha_fin ? 'days' : 'always',
  );
  const [length, setLength] = useState(
    m?.fecha_fin && m.fecha_inicio ? String(daysBetween(m.fecha_inicio, m.fecha_fin) + 1) : '',
  );
  const severalDays = schedule.mode === 'interval' && schedule.every > 24;
  const needsStart = severalDays || duration === 'days';
  const [stock, setStock] = useState('');
  const [minimum, setMinimum] = useState(m ? String(m.stock_minimo) : '');
  const [perBox, setPerBox] = useState(m?.unidades_por_caja ? String(m.unidades_por_caja) : '');
  const [active, setActive] = useState(m ? String(m.activo) : '1');
  const [note, setNote] = useState(m?.observacion ?? '');
  const [code, setCode] = useState(m?.codigo_barras ?? initialCode ?? null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const types = typeOptions(m?.unidad ?? 'comprimidos');
  const container = types.find((t) => t.value === unit)?.container ?? 'el envase';

  /** Revisa los pasos hasta `last` y devuelve lo que se va a guardar, o el problema. */
  function read(last: number) {
    const amount = parseAmount(dose);
    if (!name.trim()) return 'Completá el nombre.';
    if (!amount) return 'La dosis tiene que ser mayor que cero.';
    const box = perBox.trim() ? parseAmount(perBox) : null;
    if (perBox.trim() && !box) return 'Revisá la cantidad que trae el envase.';

    const hours = scheduleTimes(schedule);
    const chosenDays = !severalDays && onlySomeDays ? days : WEEK_DAYS.map((d) => d.value);
    // El calendario puede ser futuro, a diferencia de una fecha de nacimiento.
    const startDate = needsStart ? parseDate(start, new Date(2100, 0, 1)) : null;
    const total = Number(length);
    if (last >= 1) {
      if (hours === null) return 'Revisá los horarios.';
      if (hours.length > 0 && chosenDays.length === 0) return 'Elegí al menos un día.';
      if (needsStart && !startDate) return 'Revisá la fecha de inicio (DD/MM/AAAA).';
      if (duration === 'days' && !(Number.isInteger(total) && total > 0 && total <= 3650)) {
        return 'Poné cuántos días dura el tratamiento.';
      }
    }

    const initial = parseAmount(stock || '0');
    const min = parseAmount(minimum || '0');
    if (last >= 2 && (initial === null || min === null)) return 'Revisá las cantidades.';
    return { amount, box, hours: hours ?? [], chosenDays, startDate, total, initial: initial ?? 0, min: min ?? 0 };
  }

  function next() {
    const result = read(step);
    if (typeof result === 'string') return setError(result);
    setError(null);
    if (step < 2) setStep(step + 1);
    else save(result);
  }

  function back() {
    setError(null);
    setStep(step - 1);
  }

  async function save({ amount, box, hours, chosenDays, startDate, total, initial, min }: Exclude<ReturnType<typeof read>, string>) {
    setBusy(true);
    try {
      const owner = code ? await findByBarcode(db, code) : null;
      if (owner && owner.id !== m?.id) {
        setError(`Esa caja ya está asignada a ${owner.nombre}.`);
        return setBusy(false);
      }
      await saveMedication(
        db,
        m?.id ?? null,
        {
          nombre: name.trim(),
          dosis_toma: amount,
          unidad: unit.trim(),
          codigo_barras: code,
          unidades_por_caja: box,
          stock_minimo: min,
          activo: Number(active),
          observacion: note.trim() || null,
          fecha_inicio: startDate,
          fecha_fin: duration === 'days' ? addDays(startDate!, total - 1) : null,
          intervalo_dias: severalDays ? schedule.every / 24 : 1,
          hasta_terminar: duration === 'box' ? 1 : 0,
        },
        { times: hours, days: chosenDays },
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
    // `key` hace que cada paso empiece desde arriba.
    <FormTemplate key={step}>
      <AppText variant="subtitle">
        Paso {step + 1} de 3 · {['El medicamento', 'Cuándo se toma', 'Stock'][step]}
      </AppText>
      <Form onSubmit={next} submitLabel={step < 2 ? 'Siguiente' : 'Guardar'} submitDisabled={busy}>
        {step === 0 ? (
          <>
            <FormField label="Nombre" value={name} onChangeText={setName} />
            <Select label="Tipo de medicamento" options={types} selected={unit} onSelect={setUnit} />
            <FormField label={`Dosis por toma, en ${unit} (ej. 1 o 1/2)`} value={dose} onChangeText={setDose} />
            <FormField
              label={`Cantidad de ${unit} que trae ${container} (opcional)`}
              value={perBox}
              onChangeText={setPerBox}
              keyboardType="decimal-pad"
            />
            <AppText>{code ? `Código de la caja: ${code}` : 'Sin código de caja.'}</AppText>
            <Button title={code ? 'Escanear otra caja' : 'Escanear caja'} variant="secondary" onPress={() => setScanning(true)} />
            {code ? <Button title="Quitar código" variant="secondary" onPress={() => setCode(null)} /> : null}
            {scanning ? (
              <BarcodeScanner
                onClose={() => setScanning(false)}
                onScanned={(scanned) => {
                  setCode(scanned);
                  setScanning(false);
                }}
              />
            ) : null}
          </>
        ) : step === 1 ? (
          <>
            <ScheduleField value={schedule} onChange={setSchedule} />
            {severalDays ? null : (
              <ChipGroup
                label="Qué días"
                options={[{ value: 'all', label: 'Todos los días' }, { value: 'some', label: 'Solo ciertos días' }]}
                selected={[onlySomeDays ? 'some' : 'all']}
                onToggle={(value) => setOnlySomeDays(value === 'some')}
              />
            )}
            {!severalDays && onlySomeDays ? (
              <ChipGroup label="Días" options={WEEK_DAYS} selected={days} onToggle={toggle} />
            ) : null}
            <ChipGroup
              label="Duración"
              options={[
                { value: 'always', label: 'Siempre' },
                { value: 'days', label: 'Por unos días' },
                { value: 'box', label: 'Hasta terminar la caja' },
              ]}
              selected={[duration]}
              onToggle={setDuration}
            />
            {duration === 'days' ? (
              <FormField label="Cuántos días" value={length} onChangeText={setLength} keyboardType="number-pad" />
            ) : null}
            {needsStart ? (
              <FormField
                label="Empieza (DD/MM/AAAA)"
                value={start}
                onChangeText={(text) => setStart(maskDate(text))}
                keyboardType="number-pad"
              />
            ) : null}
          </>
        ) : (
          <>
            {m ? null : <FormField label="Cantidad disponible" value={stock} onChangeText={setStock} keyboardType="decimal-pad" />}
            {duration === 'always' ? (
              <FormField label="Avisar cuando queden" value={minimum} onChangeText={setMinimum} keyboardType="decimal-pad" />
            ) : null}
            {m ? (
              <ChipGroup
                label="Estado"
                options={[{ value: '1', label: 'Activo' }, { value: '0', label: 'Suspendido' }]}
                selected={[active as '0' | '1']}
                onToggle={setActive}
              />
            ) : null}
            <ObservationField value={note} onChangeText={setNote} />
          </>
        )}
        {error ? <AppText color="danger">{error}</AppText> : null}
      </Form>
      {step > 0 ? <Button title="Atrás" variant="secondary" disabled={busy} onPress={back} /> : null}
    </FormTemplate>
  );
}
