import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import * as auth from '@/services/google-auth';

type AuthValue = {
  /** `undefined` mientras se recupera la sesión. */
  session: auth.Session | null | undefined;
  busy: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<auth.Session | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    auth
      .restoreSession()
      .then(setSession)
      .catch(() => setSession(null));
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(auth.describeSignInError(e));
    } finally {
      setBusy(false);
    }
  }

  const value: AuthValue = {
    session,
    busy,
    error,
    signIn: () =>
      run(async () => {
        const next = await auth.signIn();
        if (next) setSession(next);
      }),
    signOut: () =>
      run(async () => {
        await auth.signOut();
        setSession(null);
      }),
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth se usa dentro de AuthProvider');
  return value;
}
