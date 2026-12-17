import { vi } from 'vitest';
import { checkoutSchema, createProductSchema } from '@orderhub/shared';
import { jsonResponse } from '@/test/utils';
import { api, ApiRequestError, request } from './api';
import { zodValidator } from './formik';
import { safeNext } from './utils';

describe('request()', () => {
  it('sends credentials and JSON, and builds query strings without empty values', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ data: [], meta: {} }));
    await api.getProducts({ q: 'rice', category: '', page: 2 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('http://api.test/products?q=rice&page=2');
    expect(init).toMatchObject({ method: 'GET', credentials: 'include' });
  });

  it('turns the API error shape into an ApiRequestError', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ error: { code: 'INSUFFICIENT_STOCK', message: 'Only 1 left', details: { available: 1 } } }, 409));
    const err = await request('/orders', { method: 'POST', body: {} }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiRequestError);
    expect(err).toMatchObject({ status: 409, code: 'INSUFFICIENT_STOCK', message: 'Only 1 left' });
  });

  it('reports network failures clearly', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(request('/products')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});

describe('zodValidator (Formik ↔ Zod)', () => {
  it('returns {} for valid values and the first message per field otherwise', () => {
    const validate = zodValidator(checkoutSchema);
    const errors = validate({ customerName: '', phone: 'x', email: 'bad', deliveryMethod: 'PICKUP', deliveryZone: '', address: '', notes: '' });
    expect(errors).toEqual({ customerName: 'Full name is required', phone: expect.stringMatching(/Nigerian/), email: 'Enter a valid email address' });
  });

  it('supports value mapping and renamed fields', () => {
    const validate = zodValidator<{ price: string }>(createProductSchema.pick({ priceKobo: true }), {
      toInput: (v) => ({ priceKobo: Number(v.price) * 100 }),
      rename: { priceKobo: 'price' },
    });
    expect(validate({ price: '-1' })).toEqual({ price: 'Price must be greater than 0' });
    expect(validate({ price: '10' })).toEqual({});
  });
});

describe('safeNext', () => {
  it('only allows same-site paths', () => {
    expect(safeNext('/checkout', '/')).toBe('/checkout');
    expect(safeNext('//evil.com', '/')).toBe('/');
    expect(safeNext('https://evil.com', '/')).toBe('/');
    expect(safeNext(null, '/admin')).toBe('/admin');
  });
});
