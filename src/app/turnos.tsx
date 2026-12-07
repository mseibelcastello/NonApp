import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { EmptyState, ReasonModal } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { listAppointments, saveSession, setAppointmentState, type Appointment, type SessionState } from '@/db';
import { AppointmentItem } from '@/features/appointments/appointment-item';
import { groupAppointments } from '@/features/appointments/logic';
import { missedResult } from '@/features/appointments/status';
import { DoneSessionItem } from '@/features/care/done-session';
import { loadSessions, type PendingSession } from '@/features/care/load-sessions';
import { PendingSessionItem } from '@/features/care/pending-session';
import { localDateTime } from '@/features/medications/logic';
import { useFocusQuery } from '@/hooks/use-focus-query';

const load = async (db: SQLiteDatabase) => ({
  ...groupAppointments(await listAppointments(db), localDateTime(new Date())),
  sessions: await loadSessions(db),
});

type Done = Awaited<ReturnType<typeof loadSessions>>['past'][number];
type Entry = { fecha_hora: string; appointment?: Appointment; session?: PendingSession; done?: Done };

/** Turnos médicos y sesiones juntos, ordenados por fecha. */
const merge = (appointments: Appointment[], sessions: PendingSession[]): Entry[] =>
  [
    ...appointments.map((appointment) => ({ fecha_hora: appointment.fecha_hora, appointment })),
    ...sessions.map((session) => ({ fecha_hora: session.fecha_hora, session })),
  ].sort((a, b) => a.fecha_hora.localeCompare(b.fecha_hora));

export default function AppointmentsScreen() {
  const { db, data, error, reload } = useFocusQuery(load);
  const [failure, setFailure] = useState<string | null>(null);
  // Lo que se guarda al contestar por qué faltó.
  const [asking, setAsking] = useState<((reason: string) => void) | null>(null);
  // Los de hoy se pueden confirmar aunque no haya llegado la hora, por ejemplo por un feriado.
  const today = localDateTime(new Date()).slice(0, 10);
  const sections: { title: string; list: Entry[]; late?: boolean }[] = [
    { title: 'Sin confirmar', list: merge(data?.unresolved ?? [], data?.sessions.unresolved ?? []), late: true },
    { title: 'Próximos', list: merge(data?.upcoming ?? [], data?.sessions.upcoming ?? []) },
    {
      title: 'Anteriores',
      list: [
        ...merge(data?.past ?? [], []),
        ...(data?.sessions.past ?? []).map((done) => ({ fecha_hora: done.fecha_hora, done })),
      ].sort((a, b) => b.fecha_hora.localeCompare(a.fecha_hora)),
    },
  ].filter((s) => s.list.length > 0);

  async function confirm(id: number, attended: boolean, reason = '') {
    setFailure(null);
    try {
      await setAppointmentState(db, id, attended ? 'realizado' : 'cancelado', attended ? null : missedResult(reason));
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
    await reload();
  }

  async function record(session: PendingSession, state: SessionState, reason = '') {
    setFailure(null);
    try {
      await saveSession(db, null, {
        atencion_id: session.care.id,
        fecha_hora: session.fecha_hora,
        estado: state,
        observacion: reason || null,
      });
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
    await reload();
  }

  return (
    <FormTemplate>
      <Button large icon="calendar" title="Agendar turno" onPress={() => router.push('/editar-turno')} />
      {failure || error ? <AppText color="danger">{failure ?? error}</AppText> : null}
      {data && !sections.length ? <EmptyState message="Todavía no hay turnos." /> : null}
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="subtitle">{section.title}</AppText>
          {section.list.map(({ appointment: a, session, done }) =>
            done ? (
              <DoneSessionItem
                key={`hecha-${done.session.id}`}
                care={done.care}
                session={done.session}
                onPress={() =>
                  router.push({ pathname: '/sesion-turno', params: { atencion: done.care.id, id: done.session.id } })
                }
              />
            ) : a ? (
              <AppointmentItem
                key={`turno-${a.id}`}
                appointment={a}
                late={section.late}
                onResult={
                  section.late || (a.estado === 'pendiente' && a.fecha_hora.startsWith(today))
                    ? (attended) =>
                        attended ? confirm(a.id, true) : setAsking(() => (reason: string) => confirm(a.id, false, reason))
                    : undefined
                }
                onPress={() => router.push({ pathname: '/turno', params: { id: a.id } })}
              />
            ) : (
              <PendingSessionItem
                key={`sesion-${session!.care.id}-${session!.fecha_hora}`}
                session={session!}
                late={section.late}
                onResult={
                  section.late || session!.fecha_hora.startsWith(today)
                    ? (state) =>
                        state === 'ausente'
                          ? setAsking(() => (reason: string) => record(session!, state, reason))
                          : record(session!, state)
                    : undefined
                }
                onPress={() =>
                  router.push({
                    pathname: '/sesion-turno',
                    params: { atencion: session!.care.id, fecha: session!.fecha_hora },
                  })
                }
              />
            ),
          )}
        </View>
      ))}
      {asking ? (
        <ReasonModal
          onCancel={() => setAsking(null)}
          onSave={(reason) => {
            setAsking(null);
            asking(reason);
          }}
        />
      ) : null}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm },
});
