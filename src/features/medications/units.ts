/** Cada tipo de medicamento se mide en una sola unidad, que es la que se guarda. */
export const MEDICATION_TYPES = [
  { value: 'comprimidos', label: 'Comprimido', container: 'la caja' },
  { value: 'cápsulas', label: 'Cápsula', container: 'la caja' },
  { value: 'ml', label: 'Jarabe o líquido (ml)', container: 'el frasco' },
  { value: 'gotas', label: 'Gotas', container: 'el frasco' },
  { value: 'sobres', label: 'Sobre', container: 'la caja' },
  { value: 'ampollas', label: 'Inyectable (ampolla)', container: 'la caja' },
  { value: 'UI', label: 'Insulina (UI)', container: 'el envase' },
  { value: 'puff', label: 'Inhalador (puff)', container: 'el envase' },
  { value: 'parches', label: 'Parche', container: 'la caja' },
  { value: 'aplicaciones', label: 'Crema o pomada', container: 'el envase' },
];

/** Conserva una unidad escrita a mano antes de que existiera la lista. */
export const typeOptions = (unit: string) =>
  MEDICATION_TYPES.some((t) => t.value === unit)
    ? MEDICATION_TYPES
    : [...MEDICATION_TYPES, { value: unit, label: `Otro (${unit})`, container: 'el envase' }];
