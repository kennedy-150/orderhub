import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { app, createCategory, createProduct, loginAs, resetDb } from './helpers';

beforeEach(resetDb);

describe('GET /products', () => {
  beforeEach(async () => {
    const grains = await createCategory('Grains');
    const drinks = await createCategory('Drinks');
    await createProduct({ name: 'Parboiled Rice 5kg', priceKobo: 850000, categoryId: grains.id });
    await createProduct({ name: 'Brown Beans 2kg', priceKobo: 420000, categoryId: grains.id });
    await createProduct({ name: 'Zobo Drink 1L', priceKobo: 150000, categoryId: drinks.id });
    await createProduct({ name: 'Hidden Rice', priceKobo: 100, categoryId: grains.id, isActive: false });
  });

  it('paginates and returns meta.total, hiding inactive products', async () => {
    const res = await request(app).get('/products?limit=2&page=1');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });
  });

  it('filters by category, searches case-insensitively and sorts', async () => {
    const res = await request(app).get('/products?category=grains&q=RICE&sort=price_asc');
    expect(res.body.data.map((p: { name: string }) => p.name)).toEqual(['Parboiled Rice 5kg']);
    const sorted = await request(app).get('/products?sort=price_asc');
    expect(sorted.body.data.map((p: { priceKobo: number }) => p.priceKobo)).toEqual([150000, 420000, 850000]);
  });

  it('rejects limit above 100 with 400', async () => {
    const res = await request(app).get('/products?limit=500');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('lets staff include inactive products, but not customers', async () => {
    const { agent } = await loginAs('STAFF');
    expect((await agent.get('/products?includeInactive=true')).body.meta.total).toBe(4);
    expect((await request(app).get('/products?includeInactive=true')).body.meta.total).toBe(3);
  });
});

describe('GET /products/:id', () => {
  it('finds by id and by slug, 404 otherwise', async () => {
    const p = await createProduct({ name: 'Garri 2kg' });
    expect((await request(app).get(`/products/${p.id}`)).body.data.name).toBe('Garri 2kg');
    expect((await request(app).get(`/products/${p.slug}`)).status).toBe(200);
    const missing = await request(app).get('/products/does-not-exist');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });
});

describe('product writes and the permissions matrix', () => {
  let categoryId: string;
  beforeEach(async () => {
    categoryId = (await createCategory('Snacks')).id;
  });
  const body = () => ({ name: 'Plantain Chips', description: 'Crunchy salted plantain chips.', priceKobo: 50000, stock: 30, categoryId });

  it('guests get 401 and customers get 403', async () => {
    expect((await request(app).post('/products').send(body())).status).toBe(401);
    const { agent } = await loginAs('CUSTOMER');
    expect((await agent.post('/products').send(body())).status).toBe(403);
  });

  it('staff can create; negative price or missing name is 400 with details, never 500', async () => {
    const { agent } = await loginAs('STAFF');
    const created = await agent.post('/products').send(body());
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ slug: 'plantain-chips', priceKobo: 50000 });

    const bad = await agent.post('/products').send({ ...body(), priceKobo: -5, name: undefined });
    expect(bad.status).toBe(400);
    const paths = bad.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['priceKobo', 'name']));
  });

  it('rejects an unknown category with 400', async () => {
    const { agent } = await loginAs('ADMIN');
    expect((await agent.post('/products').send({ ...body(), categoryId: 'nope' })).status).toBe(400);
  });

  it('staff can edit stock but cannot change prices; admins can', async () => {
    const product = await createProduct({ categoryId, priceKobo: 1000 });
    const staff = (await loginAs('STAFF')).agent;
    expect((await staff.patch(`/products/${product.id}`).send({ stock: 3 })).body.data.stock).toBe(3);
    const priceChange = await staff.patch(`/products/${product.id}`).send({ priceKobo: 2000 });
    expect(priceChange.status).toBe(403);

    const admin = (await loginAs('ADMIN')).agent;
    expect((await admin.patch(`/products/${product.id}`).send({ priceKobo: 2000 })).body.data.priceKobo).toBe(2000);
    expect((await admin.patch('/products/nope').send({ stock: 1 })).status).toBe(404);
  });

  it('only admins delete, and delete is a soft delete', async () => {
    const product = await createProduct({ categoryId });
    expect((await (await loginAs('STAFF')).agent.delete(`/products/${product.id}`)).status).toBe(403);
    const admin = (await loginAs('ADMIN')).agent;
    expect((await admin.delete(`/products/${product.id}`)).status).toBe(204);
    expect((await request(app).get(`/products/${product.id}`)).status).toBe(404);
    expect(await prisma.product.findUnique({ where: { id: product.id } })).toMatchObject({ isActive: false });
    expect((await admin.delete('/products/nope')).status).toBe(404);
  });
});

describe('GET /categories', () => {
  beforeAll(resetDb);
  it('lists categories with active product counts', async () => {
    const c = await createCategory('Household');
    await createProduct({ categoryId: c.id });
    await createProduct({ categoryId: c.id, isActive: false });
    const res = await request(app).get('/categories');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([{ id: c.id, name: 'Household', slug: 'household', productCount: 1 }]);
  });
});
