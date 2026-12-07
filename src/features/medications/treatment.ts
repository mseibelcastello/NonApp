/** Duración de un tratamiento y avisos de stock, sin dependencias para poder probarlos. */

/** Suma días a una fecha AAAA-MM-DD. */
export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Días que van de `from` a `to`, ambos AAAA-MM-DD. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

export type StockInfo = {
  stock_actual: number;
  stock_minimo: number;
  dosis_toma: number;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  intervalo_dias: number;
  hasta_terminar: number;
  tomas_por_dia: number;
  /** Días de la semana de los horarios, ej. '1,3,5'. */
  dias_semana: string | null;
  /** Tomas de hoy en adelante ya dadas u omitidas. */
  registradas: number;
};

export type StockStatus = { kind: 'finished' } | { kind: 'short'; missing: number } | { kind: 'low' } | null;

function remainingDays(m: StockInfo, today: string) {
  const start = m.fecha_inicio && m.fecha_inicio > today ? m.fecha_inicio : today;
  let count = 0;
  for (let date = start; date <= m.fecha_fin!; date = addDays(date, 1)) {
    if (m.intervalo_dias > 1 && daysBetween(m.fecha_inicio!, date) % m.intervalo_dias !== 0) continue;
    const weekDay = String(new Date(`${date}T00:00:00Z`).getUTCDay() || 7);
    if (m.dias_semana?.includes(weekDay)) count++;
  }
  return count;
}

export function stockStatus(m: StockInfo, today: string): StockStatus {
  if ((m.fecha_fin && m.fecha_fin < today) || (m.hasta_terminar && m.stock_actual <= 0)) {
    return { kind: 'finished' };
  }
  if (m.hasta_terminar) return null;
  // Con fecha de fin solo importa si alcanza para lo que falta.
  if (m.fecha_fin && m.tomas_por_dia > 0) {
    const takes = Math.max(0, remainingDays(m, today) * m.tomas_por_dia - m.registradas);
    const missing = takes * m.dosis_toma - m.stock_actual;
    return missing > 0 ? { kind: 'short', missing } : null;
  }
  return m.stock_actual <= m.stock_minimo ? { kind: 'low' } : null;
}
