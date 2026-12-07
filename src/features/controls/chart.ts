/** Cuentas del gráfico de evolución, sin dependencias para poder probarlas. */

export type Reading = { fecha_hora: string; valor: number; valor_secundario: number | null };

export type Point = { x: number; y: number; value: number };

const time = (r: Reading) => Date.parse(`${r.fecha_hora}:00Z`);

/**
 * Ubica los registros en un rectángulo de `width` x `height`. Devuelve una línea por serie
 * (la presión tiene dos), ordenada en el tiempo, y los extremos de la escala.
 */
export function chartPoints(readings: Reading[], width: number, height: number) {
  const sorted = [...readings].sort((a, b) => a.fecha_hora.localeCompare(b.fecha_hora));
  const values = sorted.flatMap((r) => [r.valor, ...(r.valor_secundario === null ? [] : [r.valor_secundario])]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const first = time(sorted[0]);
  const span = time(sorted[sorted.length - 1]) - first;
  const point = (r: Reading, value: number): Point => ({
    x: span ? ((time(r) - first) / span) * width : width / 2,
    // Con todos los valores iguales la línea va al medio.
    y: max === min ? height / 2 : height - ((value - min) / (max - min)) * height,
    value,
  });
  const series = [sorted.map((r) => point(r, r.valor))];
  if (sorted.every((r) => r.valor_secundario !== null)) {
    series.push(sorted.map((r) => point(r, r.valor_secundario!)));
  }
  return { series, min, max, from: sorted[0].fecha_hora, to: sorted[sorted.length - 1].fecha_hora };
}
