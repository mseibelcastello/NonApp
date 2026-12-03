import { router } from 'expo-router';

import { ItemList } from '@/components/organisms';
import { ListTemplate } from '@/components/templates';
import { listProfessionals } from '@/db';
import { useFocusQuery } from '@/hooks/use-focus-query';

export default function ProfessionalsScreen() {
  const { data, error } = useFocusQuery(listProfessionals);
  return (
    <ListTemplate actionLabel="Agregar profesional" onAction={() => router.push('/profesional')}>
      <ItemList
        emptyMessage={error ?? 'Todavía no hay profesionales.'}
        items={(data ?? []).map((p) => ({
          id: String(p.id),
          title: p.nombre,
          subtitle: [p.especialidad, p.establecimiento_atencion].filter(Boolean).join(' · '),
          onPress: () => router.push({ pathname: '/profesional', params: { id: p.id } }),
        }))}
      />
    </ListTemplate>
  );
}
