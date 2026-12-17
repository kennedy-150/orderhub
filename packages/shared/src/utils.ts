import type { Product } from './types';

const NG_PHONE = /^(?:\+?234|0)[789][01]\d{8}$/;

/** Accepts 08031234567, +2348031234567, 2348031234567 (spaces and dashes allowed). */
export function isValidNigerianPhone(value: string): boolean {
  if (typeof value !== 'string') return false;
  return NG_PHONE.test(value.replace(/[\s-]/g, ''));
}

/** Normalises a valid Nigerian number to +234XXXXXXXXXX. Returns the input unchanged if invalid. */
export function normalizeNigerianPhone(value: string): string {
  const compact = value.replace(/[\s-]/g, '');
  if (!NG_PHONE.test(compact)) return value;
  const local = compact.replace(/^(?:\+?234|0)/, '');
  return `+234${local}`;
}

/** slugify("Mama Gold Rice 5kg") → "mama-gold-rice-5kg" */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}

export function isProduct(x: unknown): x is Product {
  if (typeof x !== 'object' || x === null) return false;
  const p = x as Record<string, unknown>;
  return (
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.priceKobo === 'number' &&
    typeof p.stock === 'number'
  );
}

export function isProductArray(x: unknown): x is Product[] {
  return Array.isArray(x) && x.every(isProduct);
}
