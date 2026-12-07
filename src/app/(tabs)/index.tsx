import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/atoms';
import { Card, EmptyState, ListItem } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { getElder, listContacts, listProfessionals } from '@/db';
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

  return (
    <FormTemplate>
      <AppText variant="title">{data.elder.nombre}</AppText>
      <Card
        icon={late.length ? 'warning' : 'takes'}
        title={late.length ? count(late.length, 'toma atrasada', 'tomas atrasadas') : 'Sin atrasos'}
        subtitle={next ? `Próxima: ${next.hora} · ${next.nombre}` : 'No quedan tomas para hoy.'}
        onPress={() => router.push('/tomas')}
      />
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
