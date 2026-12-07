import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { Spacing } from '@/constants/theme';
import { listAppointments, type Appointment } from '@/db';
import { AppointmentItem } from '@/features/appointments/appointment-item';
import { groupAppointments } from '@/features/appointments/logic';
import { localDateTime } from '@/features/medications/logic';
import { useFocusQuery } from '@/hooks/use-focus-query';

const load = async (db: SQLiteDatabase) => groupAppointments(await listAppointments(db), localDateTime(new Date()));

export default function AppointmentsScreen() {
  const { data, error } = useFocusQuery(load);
  const sections: { title: string; list: Appointment[]; late?: boolean }[] = [
    { title: 'Sin resultado', list: data?.unresolved ?? [], late: true },
    { title: 'Próximos', list: data?.upcoming ?? [] },
    { title: 'Anteriores', list: data?.past ?? [] },
  ].filter((s) => s.list.length > 0);

  return (
    <FormTemplate>
      <Button large icon="calendar" title="Agendar turno" onPress={() => router.push('/editar-turno')} />
      {error ? <AppText color="danger">{error}</AppText> : null}
      {data && !sections.length ? <EmptyState message="Todavía no hay turnos." /> : null}
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="subtitle">{section.title}</AppText>
          {section.list.map((a) => (
            <AppointmentItem
              key={a.id}
              appointment={a}
              late={section.late}
              onPress={() => router.push({ pathname: '/turno', params: { id: a.id } })}
            />
          ))}
        </View>
      ))}
    </FormTemplate>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm },
});
