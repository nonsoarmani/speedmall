export const OTHER_CITY = 'Other';

export const NG_CITIES = [
  'Lagos', 'Abuja', 'Port Harcourt', 'Ibadan', 'Kano', 'Benin City', 'Enugu', 'Kaduna',
  'Abeokuta', 'Owerri', 'Warri', 'Jos', 'Ilorin', 'Uyo', 'Calabar', 'Asaba', 'Awka',
  'Onitsha', 'Aba', 'Akure', 'Maiduguri', 'Sokoto', OTHER_CITY,
];

const known = (c?: string | null): string | null => {
  const v = c?.trim().toLowerCase();
  return v && v !== OTHER_CITY.toLowerCase() ? v : null;
};

/** True only when both cities are known and different. Unknown or "Other" never counts as different. */
export function isDifferentCity(a?: string | null, b?: string | null): boolean {
  const x = known(a);
  const y = known(b);
  return !!x && !!y && x !== y;
}
