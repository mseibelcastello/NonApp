import type * as Google from './google-auth.google';
import { isDemoMode } from './runtime';

export type { Session } from './google-auth.google';

// `require` condicional: en Expo Go, con solo importar la librería de Google la app falla.
/* eslint-disable @typescript-eslint/no-require-imports */
const implementation: typeof Google = isDemoMode
  ? require('./google-auth.demo')
  : require('./google-auth.google');

export const {
  restoreSession,
  signIn,
  signOut,
  getAccessToken,
  renewAccessToken,
  describeSignInError,
} = implementation;
