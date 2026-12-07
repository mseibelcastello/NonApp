/** Reemplazo de Google para el modo prueba. Tiene que exportar lo mismo que la versión real. */
import type * as Google from './google-auth.google';

const SESSION = { googleId: 'demo', name: 'Usuaria de prueba', email: 'prueba@nonapp.test' };

const noDrive = async (): Promise<string> => {
  throw new Error('El modo prueba no usa Google Drive.');
};

// En modo prueba no hay inicio de sesión: se entra directo.
export const restoreSession: typeof Google.restoreSession = async () => SESSION;
export const signIn: typeof Google.signIn = async () => SESSION;
export const signOut: typeof Google.signOut = async () => {};

export const getAccessToken: typeof Google.getAccessToken = noDrive;
export const renewAccessToken: typeof Google.renewAccessToken = noDrive;

export const describeSignInError: typeof Google.describeSignInError = (error) =>
  error instanceof Error ? error.message : 'No se pudo entrar.';
