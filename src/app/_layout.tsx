import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { WelcomeTemplate } from '@/components/templates';
import { databaseNameFor, migrate, saveUser } from '@/db';
import { AuthProvider, LoginScreen, useAuth } from '@/features/auth';
import { SyncProvider } from '@/features/sync';
import type { Session } from '@/services/google-auth';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

function AppNavigator() {
  const { session } = useAuth();
  if (session === undefined) return <WelcomeTemplate title="NonApp" message="Cargando..." />;
  if (session === null) return <LoginScreen />;
  return <AccountNavigator key={session.googleId} session={session} />;
}

const DATABASE_OPTIONS = { enableChangeListener: true };

function AccountNavigator({ session }: { session: Session }) {
  const { googleId, name, email } = session;
  // Tiene que ser estable: si cambia, SQLiteProvider vuelve a abrir la base.
  const initialize = useCallback(
    async (db: SQLiteDatabase) => {
      await migrate(db);
      await saveUser(db, { name, email });
    },
    [name, email],
  );

  return (
    <SQLiteProvider databaseName={databaseNameFor(googleId)} options={DATABASE_OPTIONS} onInit={initialize}>
      <SyncProvider googleId={googleId}>
        <Stack>
          <Stack.Screen name="index" options={{ title: 'NonApp' }} />
          <Stack.Screen name="ficha" options={{ title: 'Ficha' }} />
          <Stack.Screen name="tomas" options={{ title: 'Tomas de hoy' }} />
          <Stack.Screen name="medicamentos" options={{ title: 'Medicamentos' }} />
          <Stack.Screen name="medicamento" options={{ title: 'Medicamento' }} />
          <Stack.Screen name="editar-medicamento" options={{ title: 'Medicamento' }} />
          <Stack.Screen name="stock" options={{ title: 'Stock' }} />
          <Stack.Screen name="contactos" options={{ title: 'Contactos' }} />
          <Stack.Screen name="contacto" options={{ title: 'Contacto' }} />
          <Stack.Screen name="profesionales" options={{ title: 'Profesionales' }} />
          <Stack.Screen name="profesional" options={{ title: 'Profesional' }} />
          <Stack.Screen name="mensaje" options={{ title: 'Mensaje' }} />
          <Stack.Screen name="copias" options={{ title: 'Copias anteriores' }} />
        </Stack>
      </SyncProvider>
    </SQLiteProvider>
  );
}
