import { addNetworkStateListener } from 'expo-network';
import { addDatabaseChangeListener, useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { Button } from '@/components/atoms';
import { WelcomeTemplate } from '@/components/templates';
import { isDemoMode } from '@/services/runtime';

import { restoreBackup, synchronize, type Resolution, type SyncResult } from './engine';
import { loadState } from './state';

/** Espera tras el último cambio, para juntar varios en una sola subida. */
const DELAY_MS = 4000;

type Status = 'syncing' | 'synced' | 'pending' | 'conflict' | 'other-device' | 'demo';

type SyncValue = {
  status: Status;
  syncedAt: string | null;
  error: string | null;
  syncNow: () => Promise<void>;
  restore: (backupId: string) => Promise<void>;
};

const SyncContext = createContext<SyncValue | null>(null);

type ProviderProps = { googleId: string; children: ReactNode };

export function SyncProvider(props: ProviderProps) {
  return isDemoMode ? <DemoSyncProvider {...props} /> : <DriveSyncProvider {...props} />;
}

const DEMO_VALUE: SyncValue = {
  status: 'demo',
  syncedAt: null,
  error: null,
  syncNow: async () => {},
  restore: async () => {},
};

function DemoSyncProvider({ children }: ProviderProps) {
  return <SyncContext value={DEMO_VALUE}>{children}</SyncContext>;
}

function DriveSyncProvider({ googleId, children }: ProviderProps) {
  const db = useSQLiteContext();
  const [status, setStatus] = useState<Status>('syncing');
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** `false` hasta saber si en Drive hay datos que bajar. */
  const [ready, setReady] = useState(false);
  /** Cambia al reemplazar la base, para que las pantallas vuelvan a leer. */
  const [generation, setGeneration] = useState(0);
  const queue = useRef(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Las operaciones se encadenan: nunca hay dos a la vez. */
  const run = useCallback((task: () => Promise<SyncResult>) => {
    queue.current = queue.current.then(async () => {
      setStatus('syncing');
      setError(null);
      try {
        const result = await task();
        if (result.kind === 'ok') {
          setStatus('synced');
          setSyncedAt(result.syncedAt);
          setReady(true);
          if (result.replacedLocal) setGeneration((n) => n + 1);
        } else {
          setStatus(result.kind);
        }
      } catch (e) {
        setStatus('pending');
        setError(e instanceof Error ? e.message : 'No se pudo sincronizar.');
      }
    });
    return queue.current;
  }, []);

  const syncNow = useCallback(() => run(() => synchronize(db, googleId)), [run, db, googleId]);
  const resolve = (resolution: Resolution) => run(() => synchronize(db, googleId, resolution));

  useEffect(() => {
    // Si ya sincronizó antes, se puede usar sin internet.
    loadState(googleId).then((state) => {
      if (state) {
        setSyncedAt(state.syncedAt);
        setReady(true);
      }
      syncNow();
    });

    const changes = addDatabaseChangeListener((event) => {
      if (event.databaseFilePath !== db.databasePath) return;
      setStatus((current) => (current === 'synced' ? 'pending' : current));
      clearTimeout(timer.current);
      timer.current = setTimeout(syncNow, DELAY_MS);
    });
    const app = AppState.addEventListener('change', (state) => {
      if (state !== 'inactive') syncNow();
    });
    const network = addNetworkStateListener((state) => {
      if (state.isInternetReachable) syncNow();
    });
    return () => {
      clearTimeout(timer.current);
      changes.remove();
      app.remove();
      network.remove();
    };
  }, [db, googleId, syncNow]);

  if (status === 'conflict' || status === 'other-device') {
    return (
      <WelcomeTemplate
        title={status === 'conflict' ? 'Hay dos versiones' : 'Cuenta en otro celular'}
        message={
          status === 'conflict'
            ? 'Hay cambios en este celular y también en Drive. La versión que no elijas queda guardada como copia.'
            : 'Esta cuenta pasó a usarse en otro celular. Para seguir acá, elegí qué datos usar. Los otros quedan como copia.'
        }>
        <Button title="Usar los datos de Drive" onPress={() => resolve('keep-drive')} />
        <Button title="Usar los de este celular" variant="secondary" onPress={() => resolve('keep-phone')} />
      </WelcomeTemplate>
    );
  }

  if (!ready) {
    return (
      <WelcomeTemplate
        title="NonApp"
        message={error ?? 'Buscando tus datos en Drive. La primera vez se necesita internet.'}>
        {status === 'pending' ? <Button title="Reintentar" onPress={syncNow} /> : null}
      </WelcomeTemplate>
    );
  }

  return (
    <SyncContext
      key={generation}
      value={{
        status,
        syncedAt,
        error,
        syncNow,
        restore: (backupId) => run(() => restoreBackup(db, googleId, backupId)),
      }}>
      {children}
    </SyncContext>
  );
}

export function useSync() {
  const value = use(SyncContext);
  if (!value) throw new Error('useSync se usa dentro de SyncProvider');
  return value;
}
