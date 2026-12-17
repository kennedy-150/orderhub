import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { sentMail } from '../src/lib/mailer';
import { app, checkoutDetails, createProduct, loginAs, resetDb } from './helpers';

beforeEach(resetDb);

async function placeAs(agent: ReturnType<typeof request.agent>, items: { productId: string; qty: number }[], extra = {}) {
  return agent.post('/orders').send({ ...checkoutDetails, ...extra, items });
}

describe('POST /orders', () => {
  it('requires a logged-in customer', async () => {
    const p = await createProduct();
    expect((await request(app).post('/orders').send({ ...checkoutDetails, items: [{ productId: p.id, qty: 1 }] })).status).toBe(401);
    const { agent } = await loginAs('STAFF');
    expect((await placeAs(agent, [{ productId: p.id, qty: 1 }])).status).toBe(403);
  });

  it('computes prices and totals on the server and ignores client-sent prices', async () => {
    const rice = await createProduct({ priceKobo: 850000, stock: 5 });
    const oil = await createProduct({ priceKobo: 250000, stock: 5 });
    const { agent } = await loginAs();
    const res = await placeAs(agent, [{ productId: rice.id, qty: 2 }, { productId: oil.id, qty: 1 }], { totalKobo: 1, subtotalKobo: 1 });
    expect(res.status).toBe(201);
    const subtotal = 2 * 850000 + 250000;
    expect(res.body.data).toMatchObject({
      status: 'PENDING',
      subtotalKobo: subtotal,
      vatKobo: Math.round(subtotal * 0.075),
      deliveryFeeKobo: 150000,
      totalKobo: subtotal + Math.round(subtotal * 0.075) + 150000,
      phone: '+2348031234567',
    });
    expect(res.body.data.reference).toMatch(/^OH-/);
    expect(res.body.data.items).toHaveLength(2);
    expect((await prisma.product.findUnique({ where: { id: rice.id } }))?.stock).toBe(3);
  });

  it('merges duplicate lines and charges no delivery for pickup', async () => {
    const p = await createProduct({ priceKobo: 1000, stock: 5 });
    const { agent } = await loginAs();
    const res = await placeAs(agent, [{ productId: p.id, qty: 1 }, { productId: p.id, qty: 2 }], {
      deliveryMethod: 'PICKUP',
      address: undefined,
      deliveryZone: undefined,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.items[0].qty).toBe(3);
    expect(res.body.data.deliveryFeeKobo).toBe(0);
    expect(res.body.data.address).toBeNull();
  });

  it('returns 409 for more than available stock and changes nothing', async () => {
    const a = await createProduct({ stock: 5 });
    const b = await createProduct({ stock: 1 });
    const { agent } = await loginAs();
    const res = await placeAs(agent, [{ productId: a.id, qty: 2 }, { productId: b.id, qty: 2 }]);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'INSUFFICIENT_STOCK', details: { productId: b.id, available: 1 } });
    // The decrement of product A was rolled back with the rest of the transaction.
    expect((await prisma.product.findUnique({ where: { id: a.id } }))?.stock).toBe(5);
    expect(await prisma.order.count()).toBe(0);
  });

  it('never oversells when two customers race for the last item', async () => {
    const last = await createProduct({ stock: 1 });
    const [c1, c2] = await Promise.all([loginAs(), loginAs()]);
    const results = await Promise.all([placeAs(c1.agent, [{ productId: last.id, qty: 1 }]), placeAs(c2.agent, [{ productId: last.id, qty: 1 }])]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await prisma.product.findUnique({ where: { id: last.id } }))?.stock).toBe(0);
  });

  it('rejects inactive products, an empty cart and bad checkout details with 400', async () => {
    const gone = await createProduct({ isActive: false });
    const { agent } = await loginAs();
    expect((await placeAs(agent, [{ productId: gone.id, qty: 1 }])).body.error.code).toBe('PRODUCT_UNAVAILABLE');
    expect((await placeAs(agent, [])).status).toBe(400);
    const bad = await placeAs(agent, [{ productId: gone.id, qty: 1 }], { phone: '123', email: 'x', address: '' });
    expect(bad.status).toBe(400);
    const paths = bad.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['phone', 'email', 'address']));
  });
});

describe('reading orders', () => {
  it('customers see only their own orders; another customer\'s order is 404', async () => {
    const p = await createProduct({ stock: 10 });
    const alice = await loginAs();
    const bob = await loginAs();
    const aliceOrder = (await placeAs(alice.agent, [{ productId: p.id, qty: 1 }])).body.data;
    await placeAs(bob.agent, [{ productId: p.id, qty: 1 }]);

    const list = await alice.agent.get('/orders');
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data[0].id).toBe(aliceOrder.id);
    expect((await bob.agent.get(`/orders/${aliceOrder.id}`)).status).toBe(404);
    expect((await alice.agent.get(`/orders/${aliceOrder.id}`)).status).toBe(200);
    expect((await request(app).get('/orders')).status).toBe(401);
  });

  it('staff see all orders and can filter by status', async () => {
    const p = await createProduct({ stock: 10 });
    const c = await loginAs();
    await placeAs(c.agent, [{ productId: p.id, qty: 1 }]);
    const second = (await placeAs(c.agent, [{ productId: p.id, qty: 1 }])).body.data;
    await prisma.order.update({ where: { id: second.id }, data: { status: 'PAID' } });

    const staff = (await loginAs('STAFF')).agent;
    expect((await staff.get('/orders')).body.meta.total).toBe(2);
    const paid = await staff.get('/orders?status=PAID');
    expect(paid.body.data.map((o: { id: string }) => o.id)).toEqual([second.id]);
    expect((await staff.get('/orders?status=NOPE')).status).toBe(400);
  });
});

describe('PATCH /orders/:id/status', () => {
  it('staff update status; customers get 403; unknown order 404', async () => {
    const p = await createProduct();
    const c = await loginAs();
    const order = (await placeAs(c.agent, [{ productId: p.id, qty: 1 }])).body.data;
    expect((await c.agent.patch(`/orders/${order.id}/status`).send({ status: 'PAID' })).status).toBe(403);

    const staff = (await loginAs('STAFF')).agent;
    const res = await staff.patch(`/orders/${order.id}/status`).send({ status: 'OUT_FOR_DELIVERY' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('OUT_FOR_DELIVERY');
    expect(sentMail.at(-1)?.subject).toMatch(/out for delivery/i);
    expect((await staff.patch('/orders/nope/status').send({ status: 'PAID' })).status).toBe(404);
    expect((await staff.patch(`/orders/${order.id}/status`).send({ status: 'SHIPPED' })).status).toBe(400);
  });

  it('cancelling restores stock, and a cancelled order cannot change again', async () => {
    const p = await createProduct({ stock: 4 });
    const c = await loginAs();
    const order = (await placeAs(c.agent, [{ productId: p.id, qty: 3 }])).body.data;
    expect((await prisma.product.findUnique({ where: { id: p.id } }))?.stock).toBe(1);

    const admin = (await loginAs('ADMIN')).agent;
    expect((await admin.patch(`/orders/${order.id}/status`).send({ status: 'CANCELLED' })).status).toBe(200);
    expect((await prisma.product.findUnique({ where: { id: p.id } }))?.stock).toBe(4);
    const again = await admin.patch(`/orders/${order.id}/status`).send({ status: 'PAID' });
    expect(again.status).toBe(409);
  });

  it('customers can cancel their own pending order only', async () => {
    const p = await createProduct({ stock: 2 });
    const c = await loginAs();
    const order = (await placeAs(c.agent, [{ productId: p.id, qty: 2 }])).body.data;
    const other = await loginAs();
    expect((await other.agent.post(`/orders/${order.id}/cancel`)).status).toBe(404);
    expect((await c.agent.post(`/orders/${order.id}/cancel`)).body.data.status).toBe('CANCELLED');
    expect((await c.agent.post(`/orders/${order.id}/cancel`)).status).toBe(409);
    expect((await prisma.product.findUnique({ where: { id: p.id } }))?.stock).toBe(2);
  });
});
