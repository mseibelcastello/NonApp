import { router } from 'expo-router';

import { CallButton } from '@/components/molecules';
import { ItemList } from '@/components/organisms';
import { ListTemplate } from '@/components/templates';
import { listCenters } from '@/db';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function CentersScreen() {
  const { data, error } = useFocusQuery(listCenters);
  return (
    <ListTemplate actionLabel="Agregar centro" onAction={() => router.push('/centro')}>
      <ItemList
        emptyMessage={error ?? 'Todavía no hay centros.'}
        items={(data ?? []).map((c) => ({
          id: String(c.id),
          title: c.nombre,
          subtitle: c.direccion ?? undefined,
          trailing: c.telefono ? <CallButton phone={c.telefono} name={c.nombre} /> : undefined,
          onPress: () => router.push({ pathname: '/centro', params: { id: c.id } }),
        }))}
      />
    </ListTemplate>
  );
}
