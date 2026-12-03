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
    const match = /^(\d{1,2})(?:[:.](\d{2}))?$/.exec(part);
    if (!match || Number(match[1]) > 23 || Number(match[2] ?? 0) > 59) return null;
    times.push(`${two(Number(match[1]))}:${match[2] ?? '00'}`);
  }
  return [...new Set(times)].sort();
}
