import { router } from 'expo-router';
import { useState } from 'react';

import { AppText, Button } from '@/components/atoms';
import { ChipGroup } from '@/components/molecules';
import type { Appointment } from '@/db';
import { AppointmentItem } from '@/features/appointments/appointment-item';
import { groupAppointments } from '@/features/appointments/logic';
import { localDateTime } from '@/features/medications/logic';

/** Turnos con un profesional: los que faltan y a los que ya se fue. */
export function ProfessionalVisits({ professionalId, visits }: { professionalId: number; visits: Appointment[] }) {
  const [tab, setTab] = useState<'pending' | 'done'>('pending');
  const [now] = useState(() => localDateTime(new Date()));
  const { unresolved, upcoming, past } = groupAppointments(visits, now);
  const pending = [...unresolved, ...upcoming];
  const done = past.filter((a) => a.estado === 'realizado');
  const list = tab === 'pending' ? pending : done;

  return (
    <>
      <AppText variant="subtitle">Turnos</AppText>
      <ChipGroup
        label="Cuáles ver"
        options={[
          { value: 'pending', label: `Pendientes (${pending.length})` },
          { value: 'done', label: `Asistidos (${done.length})` },
        ]}
        selected={[tab]}
        onToggle={setTab}
      />
      {list.map((a) => (
        <AppointmentItem
          key={a.id}
          appointment={a}
          late={a.estado === 'pendiente' && a.fecha_hora < now}
          onPress={() => router.push({ pathname: '/turno', params: { id: a.id } })}
        />
      ))}
      {list.length ? null : (
        <AppText color="textSecondary">
          {tab === 'pending' ? 'No hay turnos pendientes.' : 'Todavía no hay turnos asistidos.'}
        </AppText>
      )}
      <Button
        icon="calendar"
        title="Agendar turno"
        variant="secondary"
        onPress={() => router.push({ pathname: '/editar-turno', params: { profesional: professionalId } })}
      />
    </>
  );
}
