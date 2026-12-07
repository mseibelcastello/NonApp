import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { Button } from '@/components/atoms';
import { EmptyState, ListItem } from '@/components/molecules';
import { FormTemplate } from '@/components/templates';
import { getElder } from '@/db';
import { useAuth } from '@/features/auth';
import type { Elder } from '@/features/elder/form';
import { SyncStatus } from '@/features/sync';
import { isDemoMode } from '@/services/runtime';

export default function HomeScreen() {
  const db = useSQLiteContext();
  const { session, busy, signOut } = useAuth();
  /** `undefined` mientras se lee la base. */
  const [elder, setElder] = useState<Elder | null | undefined>(undefined);
  const [failure, setFailure] = useState<string | null>(null);

  // Se vuelve a leer cada vez que se regresa a esta pantalla.
  useFocusEffect(
    useCallback(() => {
      getElder(db)
        .then(setElder)
        .catch((error: Error) => setFailure(error.message));
    }, [db]),
  );

  const openElder = () => router.push('/ficha');

  return (
    <FormTemplate>
      {failure ? <EmptyState message={failure} /> : null}
      {elder === null ? (
        <EmptyState
          message={`Hola, ${session?.name}. Para empezar, creá la ficha.`}
          actionLabel="Crear ficha"
          onAction={openElder}
        />
      ) : null}
      {elder ? (
        <ListItem
          title={elder.nombre}
          subtitle={`DNI ${elder.dni} · Grupo ${elder.grupo_sanguineo}`}
          onPress={openElder}
        />
      ) : null}
      {elder ? (
        <>
          <Button title="Tomas de hoy" onPress={() => router.push('/tomas')} />
          <Button title="Medicamentos" onPress={() => router.push('/medicamentos')} />
          <Button title="Contactos" onPress={() => router.push('/contactos')} />
          <Button title="Profesionales" onPress={() => router.push('/profesionales')} />
          <Button title="Mensaje por WhatsApp" onPress={() => router.push('/mensaje')} />
        </>
      ) : null}
      <SyncStatus />
      {isDemoMode ? null : (
        <Button title="Copias anteriores" variant="secondary" onPress={() => router.push('/copias')} />
      )}
      {isDemoMode ? null : (
        <Button title="Cerrar sesión" variant="secondary" disabled={busy} onPress={signOut} />
      )}
    </FormTemplate>
  );
}
