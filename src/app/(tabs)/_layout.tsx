import { useFocusEffect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { TabBar } from '@/components/organisms';
import { getElder } from '@/db';

// El inicio es la primera pantalla aunque en la barra esté al medio.
export const unstable_settings = { anchor: 'index' };

export default function TabsLayout() {
  const db = useSQLiteContext();
  const [hasElder, setHasElder] = useState(false);

  // Las demás secciones necesitan la ficha: la barra aparece recién cuando existe.
  useFocusEffect(
    useCallback(() => {
      getElder(db).then((elder) => setHasElder(!!elder));
    }, [db]),
  );

  return (
    <Tabs
      backBehavior="initialRoute"
      tabBar={(props) => (hasElder ? <TabBar {...props} /> : null)}>
      <Tabs.Screen name="medicamentos" options={{ title: 'Medicamentos' }} />
      <Tabs.Screen name="tomas" options={{ title: 'Tomas de hoy' }} />
      <Tabs.Screen name="index" options={{ title: 'NonApp' }} />
      <Tabs.Screen name="red" options={{ title: 'Contactos' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
