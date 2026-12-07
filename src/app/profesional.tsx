import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { deleteProfessional, listProfessionals, saveProfessional, type Professional } from '@/db';
import { PersonForm, type PersonField } from '@/features/contacts/person-form';
import { formatPhone } from '@/features/contacts/phone';
import { useFocusQuery } from '@/hooks/use-focus-query';

const FIELDS: PersonField[] = [
  { key: 'nombre', label: 'Nombre', required: true },
  { key: 'especialidad', label: 'Especialidad' },
  { key: 'telefono', label: 'Celular (área y número, sin 0 ni 15)', keyboard: 'phone-pad', phone: true },
  { key: 'establecimiento_atencion', label: 'Establecimiento de atención' },
];

export default function ProfessionalScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data } = useFocusQuery(listProfessionals);
  if (!data) return <ScreenTemplate><EmptyState message="Cargando..." /></ScreenTemplate>;

  const current = data.find((p) => String(p.id) === id);
  return (
    <PersonForm
      fields={FIELDS}
      initial={{
        ...Object.fromEntries(FIELDS.map((f) => [f.key, String(current?.[f.key as keyof Professional] ?? '')])),
        telefono: formatPhone(current?.telefono),
      }}
      onSave={(v) => saveProfessional(db, current?.id ?? null, v as Omit<Professional, 'id'>)}
      onDelete={current ? () => deleteProfessional(db, current.id) : undefined}
    />
  );
}
