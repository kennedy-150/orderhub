import { describe, expect, it } from 'vitest';
import { addVat, formatNaira, toKobo, toNaira, vatOf } from '../src/money';

describe('formatNaira', () => {
  it('formats kobo as naira with two decimals and grouping', () => {
    expect(formatNaira(450000)).toBe('₦4,500.00');
  });
  it('formats zero', () => {
    expect(formatNaira(0)).toBe('₦0.00');
  });
  it('formats large values', () => {
    expect(formatNaira(123456789012)).toBe('₦1,234,567,890.12');
  });
  it('formats negative values with a leading minus', () => {
    expect(formatNaira(-150)).toBe('-₦1.50');
  });
  it('rejects non-finite input', () => {
    expect(() => formatNaira(Number.NaN)).toThrow(RangeError);
  });
});

describe('toKobo / toNaira', () => {
  it('converts naira to kobo', () => {
    expect(toKobo(4500)).toBe(450000);
  });
  it('rounds floating point noise to whole kobo', () => {
    expect(toKobo(19.99)).toBe(1999);
    expect(toKobo(0.1 + 0.2)).toBe(30);
  });
  it('handles zero and large values', () => {
    expect(toKobo(0)).toBe(0);
    expect(toKobo(10_000_000)).toBe(1_000_000_000);
  });
  it('converts back to naira', () => {
    expect(toNaira(450000)).toBe(4500);
  });
});

describe('addVat / vatOf', () => {
  it('adds 7.5% VAT by default', () => {
    expect(addVat(10000)).toBe(10750);
  });
  it('rounds VAT to whole kobo', () => {
    expect(vatOf(333)).toBe(25); // 24.975 → 25
    expect(Number.isInteger(addVat(12345))).toBe(true);
  });
  it('returns 0 for 0', () => {
    expect(addVat(0)).toBe(0);
  });
  it('accepts a custom rate', () => {
    expect(addVat(10000, 0.1)).toBe(11000);
  });
});
