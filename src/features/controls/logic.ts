/** Controles de presión, glucosa y peso, sin dependencias para poder probarlos. */

export type ControlKind = 'presion' | 'glucosa' | 'peso';

export const KINDS = {
  presion: { label: 'Presión', unit: 'mmHg', icon: 'vitals' },
  glucosa: { label: 'Glucosa', unit: 'mg/dL', icon: 'drop' },
  peso: { label: 'Peso', unit: 'kg', icon: 'scale' },
} as const;

export type ControlValues = { value: string; second: string; pulse: string };

/** Los límites solo atajan errores de tipeo; no dicen si un valor es bueno o malo. */
function inRange(text: string, min: number, max: number) {
  const n = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && n >= min && n <= max ? n : null;
}

/** La presión dicha en corto ("12,5") pasa a la del aparato ("125"). */
export function fromShort(text: string, upTo: number) {
  const n = Number(text.trim().replace(',', '.'));
  return n > 0 && n <= upTo ? String(Math.round(n * 10)) : text;
}

/** Devuelve los números a guardar o el mensaje del problema. */
export function readControl(kind: ControlKind, v: ControlValues) {
  if (kind === 'glucosa') {
    const valor = inRange(v.value, 20, 900);
    return valor === null ? 'Revisá la glucosa.' : { valor, valor_secundario: null, pulso: null };
  }
  if (kind === 'peso') {
    const valor = inRange(v.value, 20, 300);
    return valor === null ? 'Revisá el peso, en kilos.' : { valor, valor_secundario: null, pulso: null };
  }
  const valor = inRange(fromShort(v.value, 30), 50, 300);
  const valor_secundario = inRange(fromShort(v.second, 19), 20, 200);
  if (valor === null || valor_secundario === null) {
    return 'Cargá la máxima y la mínima como las muestra el aparato (ej. 120 y 80).';
  }
  if (valor_secundario >= valor) return 'La mínima tiene que ser menor que la máxima.';
  const pulso = v.pulse.trim() ? inRange(v.pulse, 20, 250) : null;
  if (v.pulse.trim() && (pulso === null || !Number.isInteger(pulso))) return 'Revisá las pulsaciones.';
  return { valor, valor_secundario, pulso };
}

/** "120/80" o "63,5" */
export function formatValue(c: { valor: number; valor_secundario: number | null }) {
  const text = (n: number) => String(n).replace('.', ',');
  return c.valor_secundario === null ? text(c.valor) : `${text(c.valor)}/${text(c.valor_secundario)}`;
}

/** AAAA-MM-DDTHH:MM → "07/12 08:30" */
export const formatWhen = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)} ${iso.slice(11)}`;

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** Cada registro del día cumple el horario programado más cercano. */
export function doneSlots(slots: string[], recorded: string[]) {
  const done = new Set<string>();
  for (const time of recorded) {
    const distance = (slot: string) => Math.abs(minutes(slot) - minutes(time));
    const nearest = [...slots].sort((a, b) => distance(a) - distance(b))[0];
    if (nearest) done.add(nearest);
  }
  return done;
}
