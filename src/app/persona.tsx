import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useEffect } from 'react';

import { EmptyState } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { listAppointments, listContacts, listProfessionals } from '@/db';
import { PersonCard } from '@/features/contacts/person-card';
import { ProfessionalVisits } from '@/features/contacts/professional-visits';
import { useFocusQuery } from '@/hooks/use-focus-query';

/** Tarjeta de un contacto o de un profesional; desde acá se edita. */
export default function PersonScreen() {
  const params = useLocalSearchParams<{ tipo: 'contacto' | 'profesional'; id: string }>();
  const professional = params.tipo === 'profesional';
  const id = Number(params.id);
  const load = useCallback(
    async (db: SQLiteDatabase) => {
      if (!professional) {
        const c = (await listContacts(db)).find((x) => x.id === id);
        return { person: c ? { name: c.nombre, role: c.vinculo, phone: c.telefono, place: null } : null, visits: [] };
      }
      const p = (await listProfessionals(db)).find((x) => x.id === id);
      return {
        person: p
          ? { name: p.nombre, role: p.especialidad, phone: p.telefono, place: p.establecimiento_atencion }
          : null,
        visits: (await listAppointments(db)).filter((a) => a.profesional_id === id),
      };
    },
    [professional, id],
  );
  const { data, error } = useFocusQuery(load);

  // Si se borró desde la edición, se vuelve a la lista.
  const deleted = data?.person === null;
  useEffect(() => {
    if (deleted) router.back();
  }, [deleted]);

  return (
    <FormTemplate>
      <Stack.Screen options={{ title: professional ? 'Profesional' : 'Contacto' }} />
      {data?.person ? (
        <>
          <PersonCard
            {...data.person}
            onEdit={() => router.push({ pathname: professional ? '/profesional' : '/contacto', params: { id } })}
          />
          {professional ? <ProfessionalVisits professionalId={id} visits={data.visits} /> : null}
        </>
      ) : (
        <EmptyState message={error ?? 'Cargando...'} />
      )}
    </FormTemplate>
  );
}
