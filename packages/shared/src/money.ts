/** Money helpers. Every amount is an integer number of kobo — never floats. */

export const VAT_RATE = 0.075;

const nairaFormatter = new Intl.NumberFormat('en-NG', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** formatNaira(450000) → "₦4,500.00" */
export function formatNaira(kobo: number): string {
  if (!Number.isFinite(kobo)) throw new RangeError('Amount must be a finite number of kobo');
  const sign = kobo < 0 ? '-' : '';
  return `${sign}₦${nairaFormatter.format(Math.abs(kobo) / 100)}`;
}

/** toKobo(4500) → 450000. Rounds to the nearest kobo. */
export function toKobo(naira: number): number {
  if (!Number.isFinite(naira)) throw new RangeError('Amount must be a finite number of naira');
  return Math.round(naira * 100);
}

/** toNaira(450000) → 4500 */
export function toNaira(kobo: number): number {
  return kobo / 100;
}

/** The VAT on an amount, rounded to whole kobo. */
export function vatOf(kobo: number, rate: number = VAT_RATE): number {
  return Math.round(kobo * rate);
}

/** addVat(10000) → 10750: the amount plus VAT, rounded to whole kobo. */
export function addVat(kobo: number, rate: number = VAT_RATE): number {
  return kobo + vatOf(kobo, rate);
}
