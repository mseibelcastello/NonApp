import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { deleteContact, listContacts, saveContact, type Contact } from '@/db';
import { PersonForm, type PersonField } from '@/features/contacts/person-form';
import { formatPhone } from '@/features/contacts/phone';
import { useFocusQuery } from '@/hooks/use-focus-query';

const FIELDS: PersonField[] = [
  { key: 'nombre', label: 'Nombre', required: true },
  { key: 'vinculo', label: 'Vínculo' },
  { key: 'telefono', label: 'Celular (área y número, sin 0 ni 15)', required: true, keyboard: 'phone-pad', phone: true },
];

export default function ContactScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data } = useFocusQuery(listContacts);
  if (!data) return <ScreenTemplate><EmptyState message="Cargando..." /></ScreenTemplate>;

  const current = data.find((c) => String(c.id) === id);
  return (
    <PersonForm
      fields={FIELDS}
      initial={{ nombre: current?.nombre ?? '', vinculo: current?.vinculo ?? '', telefono: formatPhone(current?.telefono) }}
      onSave={(v) => saveContact(db, current?.id ?? null, v as Omit<Contact, 'id'>)}
      onDelete={current ? () => deleteContact(db, current.id) : undefined}
    />
  );
}
