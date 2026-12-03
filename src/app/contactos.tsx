import { router } from 'expo-router';

import { ItemList } from '@/components/organisms';
import { ListTemplate } from '@/components/templates';
import { listContacts } from '@/db';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function ContactsScreen() {
  const { data, error } = useFocusQuery(listContacts);
  return (
    <ListTemplate actionLabel="Agregar contacto" onAction={() => router.push('/contacto')}>
      <ItemList
        emptyMessage={error ?? 'Todavía no hay contactos.'}
        items={(data ?? []).map((c) => ({
          id: String(c.id),
          title: c.nombre,
          subtitle: [c.vinculo, c.telefono].filter(Boolean).join(' · '),
          onPress: () => router.push({ pathname: '/contacto', params: { id: c.id } }),
        }))}
      />
    </ListTemplate>
  );
}
