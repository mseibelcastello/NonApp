/** Reglas de medicamentos, sin dependencias para poder probarlas solas. */

export const WEEK_DAYS = [
  { value: '1', label: 'Lu' },
  { value: '2', label: 'Ma' },
  { value: '3', label: 'Mi' },
  { value: '4', label: 'Ju' },
  { value: '5', label: 'Vi' },
  { value: '6', label: 'Sá' },
  { value: '7', label: 'Do' },
] as const;

const two = (n: number) => String(n).padStart(2, '0');

/** Fecha y hora locales, no UTC. */
export const localDate = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const localDateTime = (d: Date) => `${localDate(d)}T${two(d.getHours())}:${two(d.getMinutes())}`;
/** 1 = lunes ... 7 = domingo */
export const weekDay = (d: Date) => String(d.getDay() || 7);

/** Acepta coma decimal y fracciones simples como 1/2. */
export function parseAmount(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  const fraction = /^(\d+)\s*\/\s*(\d+)$/.exec(clean);
  const value = fraction ? Number(fraction[1]) / Number(fraction[2]) : Number(clean);
  return clean !== '' && Number.isFinite(value) && value >= 0 ? value : null;
}

/** "8, 20:30" → ['08:00', '20:30']. `null` si alguna hora no es válida. */
export function parseTimes(text: string): string[] | null {
  const times: string[] = [];
  for (const part of text.split(/[,;\s]+/).filter(Boolean)) {
    const match = /^(\d{1,2})(?:[:.]?(\d{2}))?$/.exec(part);
    if (!match || Number(match[1]) > 23 || Number(match[2] ?? 0) > 59) return null;
    times.push(`${two(Number(match[1]))}:${match[2] ?? '00'}`);
  }
  return [...new Set(times)].sort();
}

/** Los que se ofrecen como botón. */
export const INTERVALS = [4, 6, 8, 12, 24] as const;

/** Tienen que dividir al día o ser días enteros, para que las horas se repitan igual. */
export const isValidInterval = (hours: number) =>
  Number.isInteger(hours) && hours > 0 && (24 % hours === 0 || (hours % 24 === 0 && hours <= 24 * 90));

export type Schedule = {
  mode: 'interval' | 'fixed';
  first: string;
  every: number;
  /** Horas escritas a mano; `null` si se eligió un botón. */
  custom: string | null;
  fixed: string[];
  /** Hora escrita y todavía sin agregar. */
  draft: string;
};

/** Cada cuántas horas se toma, o `null` si lo escrito no sirve. */
export function intervalOf(s: Schedule): number | null {
  const hours = s.custom === null ? s.every : Number(s.custom);
  return isValidInterval(hours) ? hours : null;
}

/** Las horas del día a partir de la primera toma, en el orden en que se dan. */
export function timesEvery(first: string, every: number): string[] {
  const [hour, minute] = first.split(':');
  return Array.from({ length: Math.max(1, 24 / every) }, (_, i) => `${two((Number(hour) + i * every) % 24)}:${minute}`);
}

/** Horarios que resultan de lo elegido, o `null` si hay una hora mal escrita. */
export function scheduleTimes(s: Schedule): string[] | null {
  if (s.mode === 'interval') {
    const first = parseTimes(s.first);
    if (first === null || first.length > 1) return null;
    const every = intervalOf(s);
    return first.length && every ? timesEvery(first[0], every) : [];
  }
  const draft = parseTimes(s.draft);
  return draft === null ? null : [...new Set([...s.fixed, ...draft])].sort();
}

/** Reconstruye lo elegido a partir de las horas guardadas. */
export function toSchedule(saved: string[], intervalDays = 1): Schedule {
  const sorted = [...saved].sort();
  const empty: Schedule = { mode: 'interval', first: '', every: 8, custom: null, fixed: [], draft: '' };
  if (sorted.length === 0) return empty;
  if (intervalDays > 1) return { ...empty, first: sorted[0], custom: String(intervalDays * 24) };
  const every = 24 / sorted.length;
  if (Number.isInteger(every)) {
    // Con un intervalo, la primera es la más temprana desde las 5 de la mañana.
    const first = sorted.find((time) => time >= '05:00') ?? sorted[0];
    if ([...timesEvery(first, every)].sort().join() === sorted.join()) {
      const preset = INTERVALS.some((hours) => hours === every);
      // Dos o más horas sueltas solo cuentan como intervalo si están repartidas parejo.
      return preset ? { ...empty, first, every } : { ...empty, first, custom: String(every) };
    }
  }
  return { ...empty, mode: 'fixed', fixed: sorted };
}

/** ['08:00', '16:00', '00:00'] → "08:00, 16:00 y 00:00" */
export const joinTimes = (times: string[]) =>
  times.length < 2 ? (times[0] ?? '') : `${times.slice(0, -1).join(', ')} y ${times.at(-1)}`;

/** Frecuencia en pocas palabras, para la lista. */
export function describeFrequency(times: string[], intervalDays: number, weekDays: string | null) {
  if (times.length === 0) return 'sin horarios';
  const schedule = toSchedule(times, intervalDays);
  const often = schedule.mode === 'interval' ? `cada ${intervalOf(schedule)} horas` : `${times.length} veces por día`;
  const days = weekDays?.split(',') ?? [];
  if (intervalDays > 1 || days.length === WEEK_DAYS.length) return often;
  return `${often} (${WEEK_DAYS.filter((d) => days.includes(d.value)).map((d) => d.label).join(', ')})`;
}

/** '1,3,5' → "Lu, Mi, Vi" */
export function describeDays(weekDays: string) {
  const days = weekDays.split(',');
  if (days.length === WEEK_DAYS.length) return 'todos los días';
  return WEEK_DAYS.filter((d) => days.includes(d.value)).map((d) => d.label).join(', ');
}
