import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { app, checkoutDetails, createProduct, createUser, loginAs, resetDb } from './helpers';

beforeEach(resetDb);

// A tiny valid PNG (1×1 px).
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082',
  'hex',
);

describe('reports', () => {
  it('summary counts today\'s orders, paid revenue this week and low stock', async () => {
    const p = await createProduct({ priceKobo: 100000, stock: 3 });
    const customer = await loginAs();
    const order = (await customer.agent.post('/orders').send({ ...checkoutDetails, items: [{ productId: p.id, qty: 1 }] })).body.data;
    await prisma.order.update({ where: { id: order.id }, data: { status: 'PAID' } });

    const staff = (await loginAs('STAFF')).agent;
    const res = await staff.get('/reports/summary');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ ordersToday: 1, revenueWeekKobo: order.totalKobo, ordersToFulfil: 1 });
    expect(res.body.data.lowStock).toEqual([{ id: p.id, name: p.name, stock: 2 }]);

    const sales = await staff.get('/reports/sales');
    expect(sales.body.data).toHaveLength(14);
    expect(sales.body.data.at(-1)).toMatchObject({ orders: 1, revenueKobo: order.totalKobo });
  });

  it('is closed to customers and guests', async () => {
    expect((await request(app).get('/reports/summary')).status).toBe(401);
    expect((await (await loginAs()).agent.get('/reports/summary')).status).toBe(403);
  });
});

describe('users and staff management', () => {
  it('admin creates a staff account; staff and customers cannot', async () => {
    const body = { name: 'New Staff', email: 'new.staff@test.ng', password: 'Password123', role: 'STAFF' };
    expect((await (await loginAs('STAFF')).agent.post('/users/staff').send(body)).status).toBe(403);
    const admin = (await loginAs('ADMIN')).agent;
    const res = await admin.post('/users/staff').send(body);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ email: 'new.staff@test.ng', role: 'STAFF' });
    expect(res.body.data.passwordHash).toBeUndefined();
    expect((await admin.post('/users/staff').send(body)).status).toBe(409);
  });

  it('staff can list customers only; admin can list staff', async () => {
    await createUser('CUSTOMER');
    await createUser('STAFF');
    const staff = (await loginAs('STAFF')).agent;
    const asStaff = await staff.get('/users?role=STAFF');
    expect(asStaff.body.data.every((u: { role: string }) => u.role === 'CUSTOMER')).toBe(true);
    const admin = (await loginAs('ADMIN')).agent;
    const asAdmin = await admin.get('/users?role=STAFF');
    expect(asAdmin.body.data.length).toBeGreaterThanOrEqual(2);
    expect(asAdmin.body.data.every((u: { role: string }) => u.role === 'STAFF')).toBe(true);
  });

  it('admin can deactivate a user but not themself', async () => {
    const target = await createUser('STAFF');
    const { agent, user } = await loginAs('ADMIN');
    expect((await agent.patch(`/users/${target.id}`).send({ isActive: false })).body.data.isActive).toBe(false);
    expect((await agent.patch(`/users/${user.id}`).send({ isActive: false })).status).toBe(400);
  });
});

describe('POST /products/:id/image', () => {
  it('uploads an image to local storage when Cloudinary is not configured', async () => {
    const p = await createProduct();
    const staff = (await loginAs('STAFF')).agent;
    const res = await staff.post(`/products/${p.id}/image`).attach('image', PNG, { filename: 'p.png', contentType: 'image/png' });
    expect(res.status).toBe(200);
    expect(res.body.data.imageUrl).toMatch(/^http:\/\/localhost:3000\/uploads\/.+\.png$/);
    const served = await request(app).get(new URL(res.body.data.imageUrl).pathname);
    expect(served.status).toBe(200);
  });

  it('rejects non-images and files pretending to be images', async () => {
    const p = await createProduct();
    const staff = (await loginAs('STAFF')).agent;
    const text = await staff.post(`/products/${p.id}/image`).attach('image', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(text.status).toBe(400);
    const fake = await staff.post(`/products/${p.id}/image`).attach('image', Buffer.from('MZ not really a png at all'), { filename: 'x.png', contentType: 'image/png' });
    expect(fake.status).toBe(400);
  });

  it('rejects files over 2 MB and customers', async () => {
    const p = await createProduct();
    const big = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024 + 1)]);
    const staff = (await loginAs('STAFF')).agent;
    const res = await staff.post(`/products/${p.id}/image`).attach('image', big, { filename: 'big.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/2 MB/);
    const customer = (await loginAs()).agent;
    expect((await customer.post(`/products/${p.id}/image`).attach('image', PNG, { filename: 'p.png', contentType: 'image/png' })).status).toBe(403);
  });
});
