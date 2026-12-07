import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { ChipGroup } from '@/components/molecules';
import { Form } from '@/components/organisms';
import { saveControlPlan, type ControlPlan, type ControlType } from '@/db';
import { scheduleTimes, toSchedule, WEEK_DAYS } from '@/features/medications/logic';
import { ScheduleField } from '@/features/medications/schedule-field';

type Day = (typeof WEEK_DAYS)[number]['value'];

export type PlanFormProps = { type: ControlType; plan: ControlPlan[]; onDone: () => void };

export function PlanForm({ type, plan, onDone }: PlanFormProps) {
  const db = useSQLiteContext();
  const [schedule, setSchedule] = useState(() => {
    const saved = toSchedule(plan.map((p) => p.hora));
    // Un control sin programar arranca con horarios fijos, que es lo habitual.
    return plan.length ? saved : { ...saved, mode: 'fixed' as const };
  });
  const [days, setDays] = useState<Day[]>(
    () => (plan[0]?.dias_semana.split(',') as Day[]) ?? WEEK_DAYS.map((d) => d.value),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function store(times: string[]) {
    setBusy(true);
    try {
      await saveControlPlan(db, type, times, days);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
      setBusy(false);
    }
  }

  const remove = () =>
    Alert.alert('Quitar control periódico', 'Los registros ya cargados no se borran.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: () => store([]) },
    ]);

  function save() {
    const times = scheduleTimes(schedule);
    if (times === null) return setError('Revisá los horarios.');
    if (times.length && !days.length) return setError('Elegí al menos un día.');
    store(times);
  }

  const toggle = (day: Day) =>
    setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]));

  return (
    <>
      <Form onSubmit={save} submitLabel={plan.length ? 'Guardar cambios' : 'Guardar'} submitDisabled={busy}>
        <ScheduleField value={schedule} onChange={setSchedule} />
        <ChipGroup label="Qué días" options={WEEK_DAYS} selected={days} onToggle={toggle} singleRow />
        {error ? <AppText color="danger">{error}</AppText> : null}
      </Form>
      {plan.length ? (
        <Button title="Quitar control periódico" variant="danger" disabled={busy} onPress={remove} />
      ) : null}
    </>
  );
}
