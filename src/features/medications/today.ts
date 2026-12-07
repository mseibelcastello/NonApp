/** Orden de las tomas del día, sin dependencias para poder probarlo. */

type Take = { date: string; hora: string; estado: 'dada' | 'pospuesta' | 'omitida' | 'exceso' | null };

/** `now` es AAAA-MM-DDTHH:MM. Las pospuestas siguen pendientes. */
export function groupTakes<T extends Take>(takes: T[], now: string) {
  const when = (t: T) => `${t.date}T${t.hora}`;
  const sorted = [...takes].sort((a, b) => when(a).localeCompare(when(b)));
  const pending = sorted.filter((t) => t.estado === null || t.estado === 'pospuesta');
  return {
    late: pending.filter((t) => when(t) < now),
    later: pending.filter((t) => when(t) >= now),
    done: sorted.filter((t) => !pending.includes(t)),
  };
}
