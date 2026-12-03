import { router } from 'expo-router';

import { ItemList } from '@/components/organisms';
import { ListTemplate } from '@/components/templates';
import { listMedications } from '@/db';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function MedicationsScreen() {
  const { data, error } = useFocusQuery(listMedications);
  return (
    <ListTemplate actionLabel="Agregar medicamento" onAction={() => router.push('/medicamento')}>
      <ItemList
        emptyMessage={error ?? 'Todavía no hay medicamentos.'}
        items={(data ?? []).map((m) => ({
          id: String(m.id),
          title: m.activo ? m.nombre : `${m.nombre} (suspendido)`,
          subtitle: `Stock: ${m.stock_actual} ${m.unidad}${m.stock_actual <= m.stock_minimo ? ' · ⚠️ Queda poco' : ''}`,
          onPress: () => router.push({ pathname: '/medicamento', params: { id: m.id } }),
        }))}
      />
    </ListTemplate>
  );
}
