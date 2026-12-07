import { router } from 'expo-router';

import { CallButton } from '@/components/molecules';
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
          trailing: <CallButton phone={c.telefono} name={c.nombre} />,
          onPress: () => router.push({ pathname: '/persona', params: { tipo: 'contacto', id: c.id } }),
        }))}
      />
    </ListTemplate>
  );
}
