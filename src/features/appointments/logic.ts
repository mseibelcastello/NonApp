/** Orden y textos de los turnos, sin dependencias para poder probarlos. */

type Item = { fecha_hora: string; estado: 'pendiente' | 'realizado' | 'cancelado' };

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/** AAAA-MM-DDTHH:MM → "Lunes 07/12/2026" */
export function formatDay(iso: string) {
  const day = DAYS[new Date(`${iso.slice(0, 10)}T00:00:00Z`).getUTCDay()];
  return `${day} ${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

/** `now` es AAAA-MM-DDTHH:MM. Los pendientes que ya pasaron esperan que se diga qué ocurrió. */
export function groupAppointments<T extends Item>(list: T[], now: string) {
  const sorted = [...list].sort((a, b) => a.fecha_hora.localeCompare(b.fecha_hora));
  return {
    unresolved: sorted.filter((a) => a.estado === 'pendiente' && a.fecha_hora < now),
    upcoming: sorted.filter((a) => a.estado === 'pendiente' && a.fecha_hora >= now),
    // Lo más reciente primero.
    past: sorted.filter((a) => a.estado !== 'pendiente').reverse(),
  };
}
