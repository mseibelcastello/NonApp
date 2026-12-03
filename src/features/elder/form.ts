/** Validación de la ficha, sin dependencias para poder probarla sola. */

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export type ElderValues = {
  dni: string;
  name: string;
  /** DD/MM/AAAA */
  birthDate: string;
  bloodGroup: BloodGroup | null;
  allergies: string;
  insurance: string;
  healthCenter: string;
};

export type Elder = {
  dni: number;
  nombre: string;
  /** AAAA-MM-DD */
  fecha_nacimiento: string;
  grupo_sanguineo: BloodGroup;
  alergias: string | null;
  obra_social: string | null;
  establecimiento_salud: string | null;
};

export type ElderErrors = Partial<Record<keyof ElderValues, string>>;

export const EMPTY_VALUES: ElderValues = {
  dni: '',
  name: '',
  birthDate: '',
  bloodGroup: null,
  allergies: '',
  insurance: '',
  healthCenter: '',
};

/** Agrega las barras mientras se escribe con el teclado numérico. */
export function maskDate(text: string) {
  const d = text.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
}

export function parseDate(text: string, today = new Date()): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  const exists = date.getDate() === day && date.getMonth() === month - 1;
  if (!exists || year < 1900 || date > today) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function validate(
  values: ElderValues,
): { elder: Elder; errors: null } | { elder: null; errors: ElderErrors } {
  const errors: ElderErrors = {};
  const dni = values.dni.replace(/[.\s]/g, '');
  const name = values.name.trim();
  const birthDate = parseDate(values.birthDate);

  if (!/^\d{6,9}$/.test(dni) || Number(dni) === 0) errors.dni = 'Ingresá el DNI, solo números.';
  if (!name) errors.name = 'Ingresá el nombre.';
  if (!birthDate) errors.birthDate = 'Ingresá una fecha válida (DD/MM/AAAA).';
  if (!values.bloodGroup) errors.bloodGroup = 'Elegí el grupo sanguíneo.';
  if (Object.keys(errors).length > 0) return { elder: null, errors };

  const optional = (text: string) => text.trim() || null;
  return {
    errors: null,
    elder: {
      dni: Number(dni),
      nombre: name,
      fecha_nacimiento: birthDate!,
      grupo_sanguineo: values.bloodGroup!,
      alergias: optional(values.allergies),
      obra_social: optional(values.insurance),
      establecimiento_salud: optional(values.healthCenter),
    },
  };
}

export function toValues(elder: Elder): ElderValues {
  return {
    dni: String(elder.dni),
    name: elder.nombre,
    birthDate: elder.fecha_nacimiento.split('-').reverse().join('/'),
    bloodGroup: elder.grupo_sanguineo,
    allergies: elder.alergias ?? '',
    insurance: elder.obra_social ?? '',
    healthCenter: elder.establecimiento_salud ?? '',
  };
}
