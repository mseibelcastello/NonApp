import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { WelcomeTemplate } from '@/components/templates';
import { databaseNameFor, migrate, saveUser } from '@/db';
import { AuthProvider, LoginScreen, useAuth } from '@/features/auth';
import { Reminders } from '@/features/reminders/reminders';
import { SyncProvider } from '@/features/sync';
import type { Session } from '@/services/google-auth';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const base = colorScheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = useTheme();
  // Los encabezados de navegación usan la misma paleta que las pantallas.
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.primary,
      background: theme.background,
      card: theme.background,
      text: theme.text,
      border: theme.surface,
    },
  };
  return (
    <ThemeProvider value={navigationTheme}>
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
        <Reminders />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Inicio' }} />
          <Stack.Screen name="ficha" options={{ title: 'Ficha' }} />
          <Stack.Screen name="medicamento" options={{ title: 'Medicamento' }} />
          <Stack.Screen name="editar-medicamento" options={{ title: 'Medicamento' }} />
          <Stack.Screen name="stock" options={{ title: 'Stock' }} />
          <Stack.Screen name="controles" options={{ title: 'Controles' }} />
          <Stack.Screen name="registros" options={{ title: 'Registros' }} />
          <Stack.Screen name="historial" options={{ title: 'Historial' }} />
          <Stack.Screen name="grafico" options={{ title: 'Evolución' }} />
          <Stack.Screen name="control" options={{ title: 'Control' }} />
          <Stack.Screen name="programar-control" options={{ title: 'Control periódico' }} />
          <Stack.Screen name="contactos" options={{ title: 'Contactos' }} />
          <Stack.Screen name="contacto" options={{ title: 'Contacto' }} />
          <Stack.Screen name="profesionales" options={{ title: 'Profesionales' }} />
          <Stack.Screen name="profesional" options={{ title: 'Profesional' }} />
          <Stack.Screen name="mensaje" options={{ title: 'Mensaje' }} />
          <Stack.Screen name="atenciones" options={{ title: 'Atenciones externas' }} />
          <Stack.Screen name="atencion" options={{ title: 'Atención' }} />
          <Stack.Screen name="editar-atencion" options={{ title: 'Atención' }} />
          <Stack.Screen name="sesion" options={{ title: 'Sesión' }} />
          <Stack.Screen name="centros" options={{ title: 'Centros' }} />
          <Stack.Screen name="centro" options={{ title: 'Centro' }} />
          <Stack.Screen name="sesion-turno" options={{ title: 'Turno' }} />
          <Stack.Screen name="persona" options={{ title: 'Contacto' }} />
          <Stack.Screen name="turnos" options={{ title: 'Turnos' }} />
          <Stack.Screen name="turno" options={{ title: 'Turno' }} />
          <Stack.Screen name="editar-turno" options={{ title: 'Turno' }} />
          <Stack.Screen name="copias" options={{ title: 'Copias anteriores' }} />
        </Stack>
      </SyncProvider>
    </SQLiteProvider>
  );
}
