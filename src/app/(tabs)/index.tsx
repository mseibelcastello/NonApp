import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/atoms';
import { Card, EmptyState, ListItem } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { getElder, listAppointments, listCare, listContacts, listControls, listProfessionals } from '@/db';
import { formatDay, groupAppointments } from '@/features/appointments/logic';
import { loadSessions } from '@/features/care/load-sessions';
import { progress } from '@/features/care/logic';
import { ControlChart } from '@/features/controls/control-chart';
import { formatValue, KINDS } from '@/features/controls/logic';
import { localDateTime } from '@/features/medications/logic';
import { loadToday } from '@/features/medications/load-today';
import { describeStatus, loadWithStatus } from '@/features/medications/summary';
import { useFocusQuery } from '@/hooks/use-focus-query';

async function load(db: SQLiteDatabase) {
  const elder = await getElder(db);
  const medications = await loadWithStatus(db);
  return {
    elder,
    takes: await loadToday(db),
    active: medications.filter((m) => m.activo && m.status?.kind !== 'finished'),
    alerts: medications.filter((m) => m.activo && (m.status?.kind === 'low' || m.status?.kind === 'short')),
    // Los últimos registros de cada control, para su gráfico.
    controls: (
      await Promise.all((['presion', 'glucosa', 'peso'] as const).map(async (t) => (await listControls(db, t)).slice(0, 10)))
    ).filter((list) => list.length > 0),
    appointments: groupAppointments(await listAppointments(db), localDateTime(new Date())),
    care: await listCare(db),
    sessions: await loadSessions(db),
    contacts: (await listContacts(db)).length,
    professionals: (await listProfessionals(db)).length,
  };
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function HomeScreen() {
  const { data, error } = useFocusQuery(load);

  if (!data) return <FormTemplate><EmptyState message={error ?? 'Cargando...'} /></FormTemplate>;
  if (!data.elder) {
    return (
      <FormTemplate>
        <EmptyState
          message="Para empezar, creá la ficha."
          actionLabel="Crear ficha"
          onAction={() => router.push('/ficha')}
        />
      </FormTemplate>
    );
  }

  const { late, later } = data.takes;
  const next = later[0];
  const nextVisit = data.appointments.upcoming[0];
  const unconfirmed = data.appointments.unresolved.length + data.sessions.unresolved.length;

  return (
    <FormTemplate>
      <AppText variant="title">{data.elder.nombre}</AppText>
      <Card
        icon={late.length ? 'warning' : 'takes'}
        title={late.length ? count(late.length, 'pendiente atrasado', 'pendientes atrasados') : 'Sin atrasos'}
        subtitle={next ? `Próxima: ${next.hora} · ${next.nombre}` : 'No queda nada para hoy.'}
        onPress={() => router.push('/tomas')}
      />
      <Card
        icon="calendar"
        title="Turnos"
        subtitle={
          nextVisit
            ? `Próximo: ${formatDay(nextVisit.fecha_hora)} ${nextVisit.fecha_hora.slice(11)} · ${nextVisit.profesional}`
            : 'Sin turnos próximos'
        }
        onPress={() => router.push('/turnos')}>
        {unconfirmed ? (
          <AppText color="danger">{count(unconfirmed, 'turno sin confirmar', 'turnos sin confirmar')}</AppText>
        ) : null}
      </Card>
      <Card
        icon="care"
        title="Atenciones externas"
        subtitle={
          data.care.length
            ? data.care.map((c) => `${c.tipo} ${progress(c.realizadas, c.sesiones_autorizadas).count}`).join(' · ')
            : 'Kinesiología y otras sesiones'
        }
        onPress={() => router.push('/atenciones')}
      />
      <Card
        icon="vitals"
        title="Controles"
        subtitle={
          data.controls.length
            ? data.controls.map(([c]) => `${KINDS[c.tipo].label} ${formatValue(c)}`).join(' · ')
            : 'Presión, glucosa y peso'
        }
        onPress={() => router.push('/controles')}
      />
      {data.controls
        .filter((list) => list.length > 1)
        .map((list) => (
          <Card
            key={list[0].tipo}
            icon={KINDS[list[0].tipo].icon}
            title={`Evolución de ${KINDS[list[0].tipo].label.toLowerCase()}`}
            onPress={() => router.push({ pathname: '/grafico', params: { tipo: list[0].tipo } })}>
            <ControlChart readings={list} height={120} />
          </Card>
        ))}
      <View style={styles.grid}>
        <Card half icon="pill" title="Remedios" subtitle={count(data.active.length, 'activo', 'activos')}
          onPress={() => router.push('/medicamentos')} />
        <Card half icon="chat" title="Mensaje" subtitle="Por WhatsApp" onPress={() => router.push('/mensaje')} />
        <Card half icon="people" title="Contactos" subtitle={count(data.contacts, 'persona', 'personas')}
          onPress={() => router.push('/contactos')} />
        <Card half icon="doctor" title="Profesionales" subtitle={count(data.professionals, 'cargado', 'cargados')}
          onPress={() => router.push('/profesionales')} />
      </View>
      {data.alerts.length ? <AppText variant="subtitle">Para reponer</AppText> : null}
      {data.alerts.map((m) => (
        <ListItem
          key={m.id}
          tone="late"
          title={m.nombre}
          subtitle={`Quedan ${m.stock_actual} ${m.unidad} · ${describeStatus(m.status)}`}
          onPress={() => router.push({ pathname: '/medicamento', params: { id: m.id } })}
        />
      ))}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
