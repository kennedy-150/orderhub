import { describe, expect, it } from 'vitest';
import { addItem, cartCount, cartSubtotal, removeItem, setQty, type CartProduct } from '../src/cart';
import type { CartItem } from '../src/types';

const rice: CartProduct = { id: 'p1', name: 'Rice 5kg', priceKobo: 850000, imageUrl: null, stock: 3 };
const oil: CartProduct = { id: 'p2', name: 'Oil 1L', priceKobo: 250000, imageUrl: null, stock: 10 };

const frozen = (items: CartItem[]) => Object.freeze(items.map((i) => Object.freeze({ ...i })));

describe('addItem', () => {
  it('adds a new line', () => {
    const cart = addItem([], rice);
    expect(cart).toEqual([{ productId: 'p1', name: 'Rice 5kg', priceKobo: 850000, imageUrl: null, stock: 3, qty: 1 }]);
  });
  it('increments an existing line without mutating the input', () => {
    const before = frozen(addItem([], rice));
    const after = addItem(before, rice, 1);
    expect(after[0].qty).toBe(2);
    expect(before[0].qty).toBe(1);
    expect(after).not.toBe(before);
  });
  it('never exceeds stock', () => {
    expect(addItem([], rice, 10)[0].qty).toBe(3);
    expect(addItem(addItem([], rice, 3), rice, 1)[0].qty).toBe(3);
  });
  it('ignores out-of-stock products and non-positive quantities', () => {
    expect(addItem([], { ...rice, stock: 0 })).toEqual([]);
    expect(addItem([], rice, 0)).toEqual([]);
  });
});

describe('removeItem', () => {
  it('removes the matching line', () => {
    const cart = frozen(addItem(addItem([], rice), oil));
    expect(removeItem(cart, 'p1').map((i) => i.productId)).toEqual(['p2']);
  });
  it('returns an equal new array when the id is unknown', () => {
    const cart = frozen(addItem([], rice));
    const result = removeItem(cart, 'nope');
    expect(result).toEqual(cart);
    expect(result).not.toBe(cart);
  });
});

describe('setQty', () => {
  it('sets an exact quantity, clamped to stock', () => {
    const cart = frozen(addItem([], oil));
    expect(setQty(cart, 'p2', 4)[0].qty).toBe(4);
    expect(setQty(cart, 'p2', 99)[0].qty).toBe(10);
  });
  it('removes the line when qty is 0', () => {
    const cart = frozen(addItem([], oil));
    expect(setQty(cart, 'p2', 0)).toEqual([]);
  });
});

describe('cartCount / cartSubtotal', () => {
  const cart = addItem(addItem([], rice, 2), oil, 3);
  it('counts all units', () => {
    expect(cartCount(cart)).toBe(5);
    expect(cartCount([])).toBe(0);
  });
  it('sums price × qty in kobo', () => {
    expect(cartSubtotal(cart)).toBe(2 * 850000 + 3 * 250000);
    expect(cartSubtotal([])).toBe(0);
  });
});
