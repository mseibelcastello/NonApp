import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { deleteCenter, listCenters, saveCenter, type Center } from '@/db';
import { PersonForm, type PersonField } from '@/features/contacts/person-form';
import { formatLandline } from '@/features/contacts/phone';
import { useFocusQuery } from '@/hooks/use-focus-query';

// Un centro suele tener fijo: se agrega el 54 sin el 9 de los celulares.
const FIELDS: PersonField[] = [
  { key: 'nombre', label: 'Nombre del centro', required: true },
  { key: 'direccion', label: 'Dirección' },
  { key: 'telefono', label: 'Teléfono (área y número; si es celular, 9 adelante)', keyboard: 'phone-pad', landline: true },
];

export default function CenterScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data } = useFocusQuery(listCenters);
  if (!data) return <ScreenTemplate><EmptyState message="Cargando..." /></ScreenTemplate>;

  const current = data.find((c) => String(c.id) === id);
  return (
    <PersonForm
      fields={FIELDS}
      initial={{ nombre: current?.nombre ?? '', direccion: current?.direccion ?? '', telefono: formatLandline(current?.telefono) }}
      onSave={(v) => saveCenter(db, current?.id ?? null, v as Omit<Center, 'id'>)}
      onDelete={current ? () => deleteCenter(db, current.id) : undefined}
    />
  );
}
