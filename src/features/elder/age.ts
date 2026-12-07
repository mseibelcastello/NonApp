/** Años cumplidos a partir de una fecha AAAA-MM-DD. */
export function age(birth: string, today: Date) {
  const [year, month, day] = birth.split('-').map(Number);
  const had = today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
  return today.getFullYear() - year - (had ? 0 : 1);
}
