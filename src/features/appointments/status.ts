/** Cómo se muestra cada turno, sin dependencias. */
export const MISSED = 'No asistió';

export function appointmentStatus(a: { estado: string; resultado: string | null }, late?: boolean) {
  if (a.estado === 'realizado') return { label: 'Asistió', tone: 'done' as const };
  if (a.estado === 'cancelado') {
    return { label: a.resultado?.startsWith(MISSED) ? MISSED : 'Cancelado', tone: 'late' as const };
  }
  return late ? { label: 'Sin confirmar', tone: 'late' as const } : { label: null, tone: 'waiting' as const };
}

/** El resultado de una falta guarda el motivo detrás de la marca. */
export const missedResult = (reason: string) => (reason ? `${MISSED}: ${reason}` : MISSED);
