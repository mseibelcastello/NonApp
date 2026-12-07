import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
  type User,
} from '@react-native-google-signin/google-signin';
import Storage from 'expo-sqlite/kv-store';

import { DRIVE_SCOPE, GOOGLE_WEB_CLIENT_ID } from '@/constants/config';

export type Session = { googleId: string; name: string; email: string };

const SESSION_KEY = 'session';

GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, scopes: [DRIVE_SCOPE] });

async function saveSession({ user }: User): Promise<Session> {
  const session = { googleId: user.id, name: user.name ?? user.email, email: user.email };
  await Storage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

/** Recupera la sesión al abrir la app, también sin internet. */
export async function restoreSession(): Promise<Session | null> {
  const stored = await Storage.getItem(SESSION_KEY);
  if (!stored) return null;
  try {
    const response = await GoogleSignin.signInSilently();
    if (response.type === 'success') return await saveSession(response.data);
    await Storage.removeItem(SESSION_KEY);
    return null;
  } catch {
    // Sin conexión no se puede validar con Google: se usan los datos locales.
    return JSON.parse(stored) as Session;
  }
}

/** Devuelve `null` si la persona cancela. */
export async function signIn(): Promise<Session | null> {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) return null;

  // La persona puede iniciar sesión sin aceptar el permiso de Drive.
  if (!response.data.scopes.includes(DRIVE_SCOPE)) {
    const withDrive = await GoogleSignin.addScopes({ scopes: [DRIVE_SCOPE] });
    if (!withDrive || !isSuccessResponse(withDrive) || !withDrive.data.scopes.includes(DRIVE_SCOPE)) {
      await GoogleSignin.signOut();
      throw new Error('NonApp necesita el permiso de Google Drive para guardar los datos.');
    }
  }
  return saveSession(response.data);
}

export async function getAccessToken() {
  // Al abrir sin internet puede no haber usuario cargado todavía.
  if (!GoogleSignin.getCurrentUser()) await GoogleSignin.signInSilently();
  return (await GoogleSignin.getTokens()).accessToken;
}

/** Descarta un token vencido y pide otro. */
export async function renewAccessToken(expired: string) {
  await GoogleSignin.clearCachedAccessToken(expired);
  return getAccessToken();
}

export async function signOut() {
  await GoogleSignin.signOut();
  await Storage.removeItem(SESSION_KEY);
}

export function describeSignInError(error: unknown): string {
  if (isErrorWithCode(error)) {
    if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      return 'Este celular no tiene los Servicios de Google Play actualizados.';
    }
    return `No se pudo iniciar sesión (código ${error.code}): ${error.message}`;
  }
  return error instanceof Error ? error.message : 'No se pudo iniciar sesión.';
}
