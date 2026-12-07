import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { EmptyState, ObservationField } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { recordTake, undoTake, type TakeState } from '@/db';
import { loadToday, type CareSlot, type ControlSlot, type Take, type VisitSlot } from '@/features/medications/load-today';
import { localDateTime } from '@/features/medications/logic';
import { TakeItem } from '@/features/medications/take-item';
import { useFocusQuery } from '@/hooks/use-focus-query';

const STATUS: Partial<Record<TakeState, string>> = { dada: 'Dada', pospuesta: 'Pospuesta' };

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

  function renderTake(take: Take | ControlSlot | VisitSlot | CareSlot, late: boolean) {
    if ('care' in take) {
      const done = take.estado === 'dada';
      return (
        <TakeItem
          key={`care-${take.care}`}
          // Sin hora fija se ubica al final del día.
          hour={take.hora === '23:59' && !done ? 'Hoy' : take.hora}
          name={take.nombre}
          dose={done ? 'Ver sesiones' : 'Tocá para registrar'}
          status={take.result}
          tone={take.result === 'Asistió' ? 'done' : done || late ? 'late' : 'waiting'}
          onPress={() =>
            router.push(
              done
                ? { pathname: '/atencion', params: { id: take.care } }
                : { pathname: '/sesion', params: { atencion: take.care } },
            )
          }
        />
      );
    }

    if ('visit' in take) {
      const done = take.estado === 'dada';
      return (
        <TakeItem
          key={`visit-${take.visit}`}
          hour={take.hora}
          name={take.nombre}
          dose="Tocá para ver el turno"
          status={done ? 'Realizado' : undefined}
          tone={done ? 'done' : late ? 'late' : 'waiting'}
          onPress={() => router.push({ pathname: '/turno', params: { id: take.visit } })}
        />
      );
    }

    if ('control' in take) {
      const done = take.estado === 'dada';
      return (
        <TakeItem
          key={`${take.control}-${take.hora}`}
          hour={take.hora}
          name={take.nombre}
          dose={done ? 'Ver registros' : 'Tocá para registrar'}
          status={done ? 'Hecho' : undefined}
          tone={done ? 'done' : late ? 'late' : 'waiting'}
          onPress={() =>
            router.push({ pathname: done ? '/registros' : '/control', params: { tipo: take.control } })
          }
        />
      );
    }

    const key = `${take.horario_id}-${take.date}`;
    const isToday = take.date === data!.today;
    // Rojo para lo que no se dio a tiempo: atrasada u omitida.
    const tone = take.estado === 'dada' ? 'done' : take.estado === 'omitida' || late ? 'late' : 'waiting';
    return (
      <View key={key} style={styles.take}>
        <TakeItem
          hour={take.hora}
          date={isToday ? undefined : `${take.date.slice(8)}/${take.date.slice(5, 7)}`}
          name={take.nombre}
          dose={`${take.dosis_toma} ${take.unidad}`}
          status={take.estado === 'omitida' ? (take.motivo ?? 'Omitida') : take.estado ? STATUS[take.estado] : undefined}
          tone={tone}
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
    { title: 'Atrasadas', takes: data?.late ?? [], late: true },
    { title: 'Más tarde', takes: data?.later ?? [] },
    { title: 'Ya registradas hoy', takes: data?.done ?? [] },
  ].filter((s) => s.takes.length > 0);

  return (
    <FormTemplate>
      {failure || error ? <AppText color="danger">{failure ?? error}</AppText> : null}
      {data && sections.length === 0 ? <EmptyState message="No hay nada programado para hoy." /> : null}
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="subtitle">{section.title}</AppText>
          {section.takes.map((take) => renderTake(take, !!section.late))}
        </View>
      ))}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm },
  take: { gap: Spacing.sm },
});
