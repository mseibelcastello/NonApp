import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { addDatabaseChangeListener, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { rescheduleReminders } from './notifications';

/** Espera tras el último cambio, para rehacer los avisos una sola vez. */
const DELAY_MS = 1500;

/** Mantiene los avisos al día y abre la pantalla que corresponde al tocarlos. */
export function Reminders() {
  const db = useSQLiteContext();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        rescheduleReminders(db).catch((e) => console.warn('No se pudieron programar los avisos', e));
      }, DELAY_MS);
    };
    update();
    const changes = addDatabaseChangeListener((event) => {
      if (event.databaseFilePath === db.databasePath) update();
    });
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearTimeout(timer);
      changes.remove();
      app.remove();
    };
  }, [db]);

  useEffect(() => {
    const screen = response?.notification.request.content.data?.screen;
    if (screen !== 'tomas' && screen !== 'turnos') return;
    router.push(screen === 'tomas' ? '/tomas' : '/turnos');
    Notifications.clearLastNotificationResponse();
  }, [response]);

  return null;
}
