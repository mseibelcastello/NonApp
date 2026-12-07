/** Teléfonos para WhatsApp, con Argentina por defecto. Sin dependencias para poder probarlo. */

export const DEFAULT_PREFIX = '+54 9 ';

/**
 * Devuelve el número con código de país y solo dígitos, `''` si no se escribió nada
 * o `null` si no es válido. Un `+` de otro país se respeta.
 */
export function normalizePhone(text: string): string | null {
  const international = text.trim().startsWith('+');
  let digits = text.replace(/\D/g, '');
  if (international && !digits.startsWith('54')) {
    return digits.length >= 8 && digits.length <= 15 ? digits : null;
  }
  // El 54 se quita si vino con + o si hay más dígitos que en un número local.
  if (international || digits.length > 10) digits = digits.replace(/^54/, '');
  digits = digits.replace(/^9/, '').replace(/^0/, '');
  if (digits === '') return '';
  return digits.length === 10 ? `549${digits}` : null;
}

/** Cómo se muestra al editar un número guardado. */
export function formatPhone(stored: string | null | undefined): string {
  if (!stored) return DEFAULT_PREFIX;
  const digits = stored.replace(/\D/g, '');
  if (/^549\d{10}$/.test(digits)) return DEFAULT_PREFIX + digits.slice(3);
  // Números cargados antes de tener el código de país.
  const normalized = normalizePhone(stored);
  if (normalized?.startsWith('549')) return DEFAULT_PREFIX + normalized.slice(3);
  return `+${digits}`;
}
