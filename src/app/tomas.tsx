import type { SQLiteDatabase } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { EmptyState, ListItem, ObservationField } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { listTakesOfDay, recordTake, undoTake, type ScheduledTake, type TakeState } from '@/db';
import { localDate, localDateTime, weekDay } from '@/features/medications/logic';
import { useFocusQuery } from '@/hooks/use-focus-query';

async function loadToday(db: SQLiteDatabase) {
  const now = new Date();
  const date = localDate(now);
  return { date, takes: await listTakesOfDay(db, date, weekDay(now)) };
}

const LABELS: Record<TakeState, string> = {
  dada: '✅ Dada',
  pospuesta: '🕒 Pospuesta',
  omitida: '❌ Omitida',
  exceso: '⚠️ En exceso',
};

export default function TakesScreen() {
  const { db, data, error, reload } = useFocusQuery(loadToday);
  const [selected, setSelected] = useState<number | null>(null);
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

  const mark = (take: ScheduledTake, state: TakeState) =>
    run(() =>
      recordTake(db, {
        medicationId: take.medicamento_id,
        scheduleId: take.horario_id,
        scheduledFor: `${data!.date}T${take.hora}`,
        state,
        amount: take.dosis_toma,
        note: note.trim() || null,
        now: localDateTime(new Date()),
      }),
    );

  return (
    <FormTemplate>
      {failure || error ? <AppText color="danger">{failure ?? error}</AppText> : null}
      {data?.takes.length === 0 ? <EmptyState message="No hay tomas programadas para hoy." /> : null}
      {data?.takes.map((take) => (
        <View key={take.horario_id} style={styles.take}>
          <ListItem
            title={`${take.hora} · ${take.nombre}`}
            subtitle={`${take.dosis_toma} ${take.unidad} · ${take.estado ? LABELS[take.estado] : 'Sin registrar'}`}
            onPress={() => {
              setSelected(selected === take.horario_id ? null : take.horario_id);
              setNote('');
            }}
          />
          {selected !== take.horario_id ? null : take.estado === 'dada' || take.estado === 'omitida' ? (
            <Button title="Anular registro" variant="secondary" onPress={() => run(() => undoTake(db, take.toma_id!))} />
          ) : (
            <>
              <ObservationField value={note} onChangeText={setNote} />
              <Button title="Dada" onPress={() => mark(take, 'dada')} />
              <Button title="Pospuesta" variant="secondary" onPress={() => mark(take, 'pospuesta')} />
              <Button title="Omitida" variant="secondary" onPress={() => mark(take, 'omitida')} />
            </>
          )}
        </View>
      ))}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  take: { gap: Spacing.sm },
});
