import type { SQLiteDatabase } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { EmptyState, ListItem, ObservationField } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { listPendingTakes, listTakesOfDay, recordTake, undoTake, type ScheduledTake, type TakeState } from '@/db';
import { localDate, localDateTime, weekDay } from '@/features/medications/logic';
import { groupTakes } from '@/features/medications/today';
import { addDays } from '@/features/medications/treatment';
import { useFocusQuery } from '@/hooks/use-focus-query';

/** Hasta dónde se buscan tomas sin registrar. */
const DAYS_BACK = 30;

type Take = ScheduledTake & { date: string };

async function loadToday(db: SQLiteDatabase) {
  const now = new Date();
  const today = localDate(now);
  const previous = Array.from({ length: DAYS_BACK }, (_, i) => {
    const date = addDays(today, -(i + 1));
    return { date, day: weekDay(new Date(`${date}T12:00`)) };
  });
  const takes: Take[] = [
    ...(await listPendingTakes(db, previous)),
    ...(await listTakesOfDay(db, today, weekDay(now))).map((t) => ({ ...t, date: today })),
  ];
  return { today, ...groupTakes(takes, localDateTime(now)) };
}

function describe(take: Take) {
  if (take.estado === 'dada') return '✅ Dada';
  if (take.estado === 'omitida') return `❌ ${take.motivo ?? 'Omitida'}`;
  return take.estado === 'pospuesta' ? '🕒 Pospuesta' : 'Sin registrar';
}

export default function TakesScreen() {
  const { db, data, error, reload } = useFocusQuery(loadToday);
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [failure, setFailure] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setFailure(null);
    try {
      await action();
      setSelected(null);
      setNote('');
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
    await reload();
  }

  const mark = (take: Take, state: TakeState, reason: string | null = null) =>
    run(() =>
      recordTake(db, {
        medicationId: take.medicamento_id,
        scheduleId: take.horario_id,
        scheduledFor: `${take.date}T${take.hora}`,
        state,
        amount: take.dosis_toma,
        reason,
        note: note.trim() || null,
        now: localDateTime(new Date()),
      }),
    );

  function renderTake(take: Take) {
    const key = `${take.horario_id}-${take.date}`;
    const isToday = take.date === data!.today;
    const day = isToday ? '' : `${take.date.slice(8)}/${take.date.slice(5, 7)} · `;
    return (
      <View key={key} style={styles.take}>
        <ListItem
          title={`${day}${take.hora} · ${take.nombre}`}
          subtitle={`${take.dosis_toma} ${take.unidad} · ${describe(take)}`}
          onPress={() => {
            setSelected(selected === key ? null : key);
            setNote('');
          }}
        />
        {selected !== key ? null : take.estado === 'dada' || take.estado === 'omitida' ? (
          <Button title="Anular registro" variant="secondary" onPress={() => run(() => undoTake(db, take.toma_id!))} />
        ) : (
          <>
            <ObservationField value={note} onChangeText={setNote} />
            <Button title="Dada" onPress={() => mark(take, 'dada')} />
            {isToday ? <Button title="Pospuesta" variant="secondary" onPress={() => mark(take, 'pospuesta')} /> : null}
            <Button title="Se olvidó" variant="secondary" onPress={() => mark(take, 'omitida', 'Olvidada')} />
            <Button title="Se suspendió" variant="secondary" onPress={() => mark(take, 'omitida', 'Suspendida')} />
          </>
        )}
      </View>
    );
  }

  const sections = [
    { title: '⚠️ Atrasadas', takes: data?.late ?? [] },
    { title: 'Más tarde', takes: data?.later ?? [] },
    { title: 'Ya registradas hoy', takes: data?.done ?? [] },
  ].filter((s) => s.takes.length > 0);

  return (
    <FormTemplate>
      {failure || error ? <AppText color="danger">{failure ?? error}</AppText> : null}
      {data && sections.length === 0 ? <EmptyState message="No hay tomas programadas para hoy." /> : null}
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="subtitle">{section.title}</AppText>
          {section.takes.map(renderTake)}
        </View>
      ))}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm },
  take: { gap: Spacing.sm },
});
