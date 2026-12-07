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

/** Dividen al día o son días enteros, para que las horas se repitan igual. */
export const INTERVALS = [4, 6, 8, 12, 24, 48, 72] as const;

export type Schedule = {
  mode: 'interval' | 'fixed';
  first: string;
  every: number;
  fixed: string[];
  /** Hora escrita y todavía sin agregar. */
  draft: string;
};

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
    return first.length ? timesEvery(first[0], s.every) : [];
  }
  const draft = parseTimes(s.draft);
  return draft === null ? null : [...new Set([...s.fixed, ...draft])].sort();
}

/** Reconstruye lo elegido a partir de las horas guardadas. */
export function toSchedule(saved: string[], intervalDays = 1): Schedule {
  const sorted = [...saved].sort();
  const empty: Schedule = { mode: 'interval', first: '', every: 8, fixed: [], draft: '' };
  if (sorted.length === 0) return empty;
  if (intervalDays > 1) return { ...empty, first: sorted[0], every: intervalDays * 24 };
  const every = INTERVALS.find((hours) => 24 / hours === sorted.length);
  if (every) {
    // Con un intervalo, la primera es la más temprana desde las 5 de la mañana.
    const first = sorted.find((time) => time >= '05:00') ?? sorted[0];
    if ([...timesEvery(first, every)].sort().join() === sorted.join()) return { ...empty, first, every };
  }
  return { ...empty, mode: 'fixed', fixed: sorted };
}

/** ['08:00', '16:00', '00:00'] → "08:00, 16:00 y 00:00" */
export const joinTimes = (times: string[]) =>
  times.length < 2 ? (times[0] ?? '') : `${times.slice(0, -1).join(', ')} y ${times.at(-1)}`;
