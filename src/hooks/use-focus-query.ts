import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useState } from 'react';

/** Lee de la base cada vez que se entra a la pantalla. `query` tiene que ser estable. */
export function useFocusQuery<T>(query: (db: SQLiteDatabase) => Promise<T>) {
  const db = useSQLiteContext();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(
    () =>
      query(db)
        .then((result) => {
          setData(result);
          setError(null);
        })
        .catch((e: Error) => setError(e.message)),
    [db, query],
  );

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { db, data, error, reload };
}
