/** Textos y avance de las atenciones, sin dependencias para poder probarlos. */

export const SESSION_LABELS = {
  realizada: 'Asistió',
  ausente: 'Faltó',
  cancelada: 'No hubo',
  programada: 'Programada',
} as const;

/** "3 de 10" y lo que queda; sin sesiones autorizadas, solo lo hecho. */
export function progress(done: number, authorized: number | null) {
  if (authorized === null) return { count: String(done), note: done === 1 ? 'sesión hecha' : 'sesiones hechas' };
  const left = authorized - done;
  const note =
    left > 1 ? `Quedan ${left} sesiones` : left === 1 ? 'Queda 1 sesión' : left === 0 ? 'Se completaron' : `${-left} de más`;
  return { count: `${done} de ${authorized}`, note };
}

type Plan = {
  id: number;
  /** '1,3,5' */
  dias_semana: string | null;
  hora: string | null;
  sesiones_autorizadas: number | null;
  realizadas: number;
  creado_en: string | null;
};

export type Expected = {
  careId: number;
  fecha_hora: string;
  /** Qué número de sesión sería; `null` si no hay un total autorizado. */
  number: number | null;
};

/** Hasta dónde se reclaman sesiones sin confirmar. */
const BACK = 30;
/** Cuánto se adelanta sin un total autorizado, y el tope con él. */
const AHEAD = 7;
const MAX_AHEAD = 730;

const shift = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/**
 * Agenda de una atención: las sesiones pasadas sin resultado y las que faltan hasta completar
 * las autorizadas. Nada se descuenta solo. Al marcar que una no se hizo, ese día queda afuera
 * y se agrega otra en el siguiente día que toque. `recorded` son las fechas ya registradas.
 */
export function expectedSessions(plan: Plan, recorded: string[], now: string) {
  const unresolved: Expected[] = [];
  const upcoming: Expected[] = [];
  const total = plan.sesiones_autorizadas;
  const left = total === null ? Infinity : total - plan.realizadas;
  if (!plan.dias_semana || left <= 0) return { unresolved, upcoming };

  const today = now.slice(0, 10);
  const done = new Set(recorded.map((r) => r.slice(0, 10)));
  const last = total === null ? AHEAD : MAX_AHEAD;
  // Las pendientes de confirmar también ocupan lugar: no se agendan más que las que faltan.
  for (let offset = -BACK; offset <= last && unresolved.length + upcoming.length < left; offset++) {
    const date = shift(today, offset);
    const weekDay = String(new Date(`${date}T00:00:00Z`).getUTCDay() || 7);
    if (done.has(date) || !plan.dias_semana.includes(weekDay)) continue;
    const fecha_hora = `${date}T${plan.hora ?? '23:59'}`;
    // Lo anterior a la carga de la atención no se reclama.
    if (plan.creado_en && fecha_hora < plan.creado_en) continue;
    const number = total === null ? null : plan.realizadas + unresolved.length + upcoming.length + 1;
    (fecha_hora < now ? unresolved : upcoming).push({ careId: plan.id, fecha_hora, number });
  }
  return { unresolved, upcoming };
}
