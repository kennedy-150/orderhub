import { describe, expect, it } from 'vitest';
import {
  checkoutSchema,
  createProductSchema,
  loginSchema,
  placeOrderSchema,
  signupSchema,
  updateProductSchema,
} from '../src/schemas';

const validProduct = {
  name: 'Parboiled Rice 5kg',
  description: 'Stone-free long grain parboiled rice.',
  priceKobo: 850000,
  stock: 20,
  categoryId: 'cat1',
};

const validCheckout = {
  customerName: 'Ada Obi',
  phone: '08031234567',
  email: 'ada@example.com',
  deliveryMethod: 'DELIVERY' as const,
  deliveryZone: 'LAGOS_MAINLAND' as const,
  address: '12 Allen Avenue, Ikeja',
};

const messagesFor = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }, field: string) =>
  result.error?.issues.filter((i) => i.path.join('.') === field).map((i) => i.message) ?? [];

describe('createProductSchema', () => {
  it('accepts a valid product', () => {
    expect(createProductSchema.safeParse(validProduct).success).toBe(true);
  });
  it('rejects a negative price', () => {
    const r = createProductSchema.safeParse({ ...validProduct, priceKobo: -5 });
    expect(r.success).toBe(false);
    expect(messagesFor(r, 'priceKobo')[0]).toMatch(/greater than 0/);
  });
  it('rejects an empty name', () => {
    const r = createProductSchema.safeParse({ ...validProduct, name: '  ' });
    expect(r.success).toBe(false);
    expect(messagesFor(r, 'name').length).toBeGreaterThan(0);
  });
  it('rejects fractional kobo', () => {
    expect(createProductSchema.safeParse({ ...validProduct, priceKobo: 10.5 }).success).toBe(false);
  });
});

describe('updateProductSchema', () => {
  it('allows partial updates', () => {
    expect(updateProductSchema.safeParse({ stock: 3 }).success).toBe(true);
  });
  it('still validates the fields it receives', () => {
    expect(updateProductSchema.safeParse({ priceKobo: -1 }).success).toBe(false);
  });
});

describe('checkoutSchema', () => {
  it('accepts a valid delivery checkout', () => {
    expect(checkoutSchema.safeParse(validCheckout).success).toBe(true);
  });
  it('rejects an invalid email', () => {
    const r = checkoutSchema.safeParse({ ...validCheckout, email: 'not-an-email' });
    expect(messagesFor(r, 'email')).toContain('Enter a valid email address');
  });
  it('rejects an invalid phone', () => {
    const r = checkoutSchema.safeParse({ ...validCheckout, phone: '12345' });
    expect(messagesFor(r, 'phone')[0]).toMatch(/Nigerian phone/);
  });
  it('requires an address and zone for delivery', () => {
    const r = checkoutSchema.safeParse({ ...validCheckout, address: '', deliveryZone: undefined });
    expect(messagesFor(r, 'address')).toContain('Delivery address is required');
    expect(messagesFor(r, 'deliveryZone')).toContain('Choose a delivery zone');
  });
  it('does not require an address for pickup', () => {
    const r = checkoutSchema.safeParse({ ...validCheckout, deliveryMethod: 'PICKUP', address: undefined, deliveryZone: undefined });
    expect(r.success).toBe(true);
  });
});

describe('placeOrderSchema', () => {
  it('requires at least one item', () => {
    const r = placeOrderSchema.safeParse({ ...validCheckout, items: [] });
    expect(messagesFor(r, 'items')).toContain('Your cart is empty');
  });
  it('strips client-sent prices', () => {
    const r = placeOrderSchema.safeParse({ ...validCheckout, totalKobo: 1, items: [{ productId: 'p1', qty: 1, priceKobo: 1 }] });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data).not.toHaveProperty('totalKobo');
      expect(r.data.items[0]).not.toHaveProperty('priceKobo');
    }
  });
});

describe('auth schemas', () => {
  const signup = { name: 'Ada Obi', email: 'ada@example.com', password: 'secret123', confirmPassword: 'secret123' };
  it('accepts a valid signup', () => {
    expect(signupSchema.safeParse(signup).success).toBe(true);
  });
  it('rejects mismatched passwords', () => {
    const r = signupSchema.safeParse({ ...signup, confirmPassword: 'secret124' });
    expect(messagesFor(r, 'confirmPassword')).toContain('Passwords do not match');
  });
  it('rejects weak passwords', () => {
    expect(signupSchema.safeParse({ ...signup, password: 'short', confirmPassword: 'short' }).success).toBe(false);
    expect(signupSchema.safeParse({ ...signup, password: 'lettersonly', confirmPassword: 'lettersonly' }).success).toBe(false);
  });
  it('login rejects invalid email and empty password', () => {
    const r = loginSchema.safeParse({ email: 'x', password: '' });
    expect(messagesFor(r, 'email')).toContain('Enter a valid email address');
    expect(messagesFor(r, 'password')).toContain('Password is required');
  });
});
