import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { localDateTime } from '@/features/medications/logic';

import { loadReminderSources } from './load';
import { planReminders } from './plan';

const CHANNEL = 'recordatorios';
/** iOS admite 64 avisos programados y Android 500. */
const LIMIT = Platform.OS === 'ios' ? 60 : 200;

// Que también se vean con la app abierta.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Pide permiso si hace falta. Android 13 solo lo pregunta si ya existe un canal. */
export async function allowReminders() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Recordatorios',
      // El lint no sigue el `export *` de la librería; el tipo sí existe (lo comprueba tsc).
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500],
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

let queue: Promise<unknown> = Promise.resolve();

/** Rehace todos los avisos según la base. Las llamadas se encadenan para no duplicar. */
export function rescheduleReminders(db: SQLiteDatabase) {
  const next = queue.then(async () => {
    if (!(await allowReminders())) return;
    const now = new Date();
    const reminders = planReminders(await loadReminderSources(db, now), localDateTime(now), LIMIT);
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const r of reminders) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: r.body, sound: true, data: { screen: r.screen } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(`${r.at}:00`),
          channelId: CHANNEL,
        },
      });
    }
  });
  queue = next.catch(() => {});
  return next;
}

export const sendTestReminder = () =>
  Notifications.scheduleNotificationAsync({
    content: { title: 'Aviso de prueba', body: 'Así van a llegar los recordatorios.', sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
