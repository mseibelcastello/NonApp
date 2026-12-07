/** Qué avisos programar. Sin dependencias para poder probarlo. */

export type Reminder = {
  /** AAAA-MM-DDTHH:MM en hora local. */
  at: string;
  title: string;
  body: string;
  /** Pantalla que se abre al tocarlo. */
  screen: 'tomas' | 'turnos';
};

export type ReminderSources = {
  takes: { date: string; hora: string; nombre: string; dosis: string }[];
  controls: { date: string; hora: string; nombre: string }[];
  /** Turnos médicos pendientes y sesiones próximas. `time` es `null` si no tiene hora. */
  visits: { date: string; time: string | null; name: string; place: string | null }[];
};

/** Cuánto antes se avisa un turno, además del día anterior. */
const HOURS_BEFORE = 2;

const shift = (at: string, hours: number) =>
  new Date(Date.parse(`${at}:00Z`) + hours * 3_600_000).toISOString().slice(0, 16);

/** Los avisos posteriores a `now`, del más cercano al más lejano y como mucho `limit`. */
export function planReminders({ takes, controls, visits }: ReminderSources, now: string, limit: number) {
  const reminders: Reminder[] = [];

  // Lo que toca a la misma hora va en un solo aviso.
  const medicines = new Map<string, string[]>();
  for (const t of takes) {
    const at = `${t.date}T${t.hora}`;
    medicines.set(at, [...(medicines.get(at) ?? []), `${t.nombre} (${t.dosis})`]);
  }
  for (const [at, list] of medicines) {
    reminders.push({ at, title: `Remedios de las ${at.slice(11)}`, body: list.join(', '), screen: 'tomas' });
  }

  for (const c of controls) {
    reminders.push({ at: `${c.date}T${c.hora}`, title: c.nombre, body: `Toca a las ${c.hora}`, screen: 'tomas' });
  }

  for (const v of visits) {
    const detail = [v.name, v.place].filter(Boolean).join(' · ');
    const time = v.time ? ` a las ${v.time}` : '';
    reminders.push({
      at: shift(`${v.date}T${v.time ?? '20:00'}`, -24),
      title: `Mañana hay turno${time}`,
      body: detail,
      screen: 'turnos',
    });
    reminders.push({
      at: v.time ? shift(`${v.date}T${v.time}`, -HOURS_BEFORE) : `${v.date}T08:00`,
      title: `Hoy hay turno${time}`,
      body: detail,
      screen: 'turnos',
    });
  }

  return reminders
    .filter((r) => r.at > now)
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(0, limit);
}
