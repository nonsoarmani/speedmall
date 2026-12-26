/**
 * Turns whatever a Nigerian seller types ("0801 234 5678", "+234 801 234 5678", "8012345678")
 * into the international format WhatsApp needs ("2348012345678"). Returns null if it is not
 * a valid Nigerian mobile number.
 */
export function normalizeNigerianNumber(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  if (/^234[789]\d{9}$/.test(digits)) return digits;
  if (/^0[789]\d{9}$/.test(digits)) return `234${digits.slice(1)}`;
  if (/^[789]\d{9}$/.test(digits)) return `234${digits}`;
  return null;
}

/** "2348012345678" -> "0801 234 5678" for display. */
export function formatLocalNumber(international: string): string {
  const local = international.startsWith('234') ? `0${international.slice(3)}` : international;
  return local.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3');
}

export function buildWhatsAppUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildInterestMessage(opts: { title: string; price: number; link: string }): string {
  const price = `₦${Math.round(opts.price).toLocaleString('en-NG')}`;
  return `Hello 👋 I saw "${opts.title}" (${price}) on SpeedMall and I'm interested. Is it still available?\n${opts.link}`;
}
