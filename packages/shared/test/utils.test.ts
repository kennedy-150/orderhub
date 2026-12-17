import { describe, expect, it } from 'vitest';
import { computeTotals, deliveryFee } from '../src/delivery';
import { orderProgressIndex, orderStatusLabel } from '../src/status';
import { first, isProductArray, isValidNigerianPhone, normalizeNigerianPhone, slugify } from '../src/utils';

describe('isValidNigerianPhone', () => {
  it.each(['08031234567', '07011112222', '09098765432', '+2348031234567', '2348031234567', '0803 123 4567', '0803-123-4567'])(
    'accepts %s',
    (n) => expect(isValidNigerianPhone(n)).toBe(true),
  );
  it.each(['', '12345', '0803123456', '080312345678', '06031234567', '+1 555 123 4567', 'abcdefghijk'])('rejects %s', (n) =>
    expect(isValidNigerianPhone(n)).toBe(false),
  );
  it('normalises to +234 format', () => {
    expect(normalizeNigerianPhone('0803 123 4567')).toBe('+2348031234567');
  });
});

describe('slugify', () => {
  it('makes URL-safe slugs', () => {
    expect(slugify('Mama Gold Rice 5kg')).toBe('mama-gold-rice-5kg');
    expect(slugify('  Crème brûlée & Tea!! ')).toBe('creme-brulee-tea');
  });
});

describe('delivery and totals', () => {
  it('looks up the fee by zone', () => {
    expect(deliveryFee('LAGOS_MAINLAND')).toBe(150000);
    expect(deliveryFee('IKORODU_EPE')).toBe(300000);
  });
  it('computes subtotal + VAT + delivery', () => {
    expect(computeTotals(100000, 'DELIVERY', 'LAGOS_ISLAND')).toEqual({
      subtotalKobo: 100000,
      vatKobo: 7500,
      deliveryFeeKobo: 200000,
      totalKobo: 307500,
    });
  });
  it('charges no delivery for pickup', () => {
    expect(computeTotals(100000, 'PICKUP', 'LAGOS_ISLAND').deliveryFeeKobo).toBe(0);
  });
});

describe('status helpers', () => {
  it('labels every status', () => {
    expect(orderStatusLabel('OUT_FOR_DELIVERY')).toBe('Out for delivery');
  });
  it('places cancelled off the progress path', () => {
    expect(orderProgressIndex('PENDING')).toBe(0);
    expect(orderProgressIndex('DELIVERED')).toBe(4);
    expect(orderProgressIndex('CANCELLED')).toBe(-1);
  });
});

describe('generic helpers', () => {
  it('first returns the first item or undefined', () => {
    expect(first([3, 4])).toBe(3);
    expect(first([])).toBeUndefined();
  });
  it('isProductArray narrows unknown data', () => {
    expect(isProductArray([{ id: '1', name: 'x', priceKobo: 1, stock: 1 }])).toBe(true);
    expect(isProductArray([{ id: 1 }])).toBe(false);
    expect(isProductArray('nope')).toBe(false);
  });
});
