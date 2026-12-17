import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { sentMail } from '../src/lib/mailer';
import { app, checkoutDetails, createProduct, loginAs, resetDb, signPaystack } from './helpers';

beforeEach(resetDb);

async function pendingOrder() {
  const p = await createProduct({ priceKobo: 100000, stock: 10 });
  const customer = await loginAs();
  const order = (await customer.agent.post('/orders').send({ ...checkoutDetails, items: [{ productId: p.id, qty: 2 }] })).body.data;
  const init = await customer.agent.post(`/orders/${order.id}/pay`);
  return { customer, order, init };
}

function webhook(payload: object, signature?: string) {
  const body = JSON.stringify(payload);
  return request(app)
    .post('/webhooks/paystack')
    .set('Content-Type', 'application/json')
    .set('x-paystack-signature', signature ?? signPaystack(body))
    .send(body);
}

describe('POST /orders/:id/pay', () => {
  it('initialises a payment and returns an authorization URL (mock mode in tests)', async () => {
    const { order, init } = await pendingOrder();
    expect(init.status).toBe(200);
    expect(init.body.data).toMatchObject({ mode: 'mock', reference: expect.stringMatching(new RegExp(`^${order.reference}-`)) });
    expect(init.body.data.authorizationUrl).toContain('/payment/mock?reference=');
    const payment = await prisma.payment.findUnique({ where: { reference: init.body.data.reference } });
    expect(payment).toMatchObject({ status: 'PENDING', amountKobo: order.totalKobo });
  });

  it('refuses another customer\'s order (404) and non-pending orders (409)', async () => {
    const { customer, order } = await pendingOrder();
    const stranger = await loginAs();
    expect((await stranger.agent.post(`/orders/${order.id}/pay`)).status).toBe(404);
    await prisma.order.update({ where: { id: order.id }, data: { status: 'PAID' } });
    const res = await customer.agent.post(`/orders/${order.id}/pay`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ORDER_NOT_PAYABLE');
  });
});

describe('POST /webhooks/paystack', () => {
  it('rejects a webhook without a valid signature with 401', async () => {
    const { init } = await pendingOrder();
    const res = await webhook({ event: 'charge.success', data: { reference: init.body.data.reference, amount: 1 } }, 'forged');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_SIGNATURE');
  });

  it('marks the order PAID, records the payment and emails the customer', async () => {
    const { order, init } = await pendingOrder();
    const reference = init.body.data.reference;
    const res = await webhook({ event: 'charge.success', data: { reference, amount: order.totalKobo, status: 'success' } });
    expect(res.status).toBe(200);
    expect(res.body.outcome).toBe('paid');
    expect(await prisma.order.findUnique({ where: { id: order.id } })).toMatchObject({ status: 'PAID' });
    expect(await prisma.payment.findUnique({ where: { reference } })).toMatchObject({ status: 'SUCCESS' });
    expect(sentMail.at(-1)?.subject).toContain(order.reference);
  });

  it('is idempotent: the same webhook twice processes the payment once', async () => {
    const { order, init } = await pendingOrder();
    const payload = { event: 'charge.success', data: { reference: init.body.data.reference, amount: order.totalKobo } };
    const results = await Promise.all([webhook(payload), webhook(payload)]);
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(results.map((r) => r.body.outcome).sort()).toEqual(['already_processed', 'paid']);
    expect(await prisma.payment.count({ where: { orderId: order.id, status: 'SUCCESS' } })).toBe(1);
  });

  it('does not mark an order paid when the amount does not match', async () => {
    const { order, init } = await pendingOrder();
    const res = await webhook({ event: 'charge.success', data: { reference: init.body.data.reference, amount: 100 } });
    expect(res.body.outcome).toBe('amount_mismatch');
    expect(await prisma.order.findUnique({ where: { id: order.id } })).toMatchObject({ status: 'PENDING' });
  });
});

describe('dev-mode checkout and verify', () => {
  it('completes a mock payment and verify returns the paid order', async () => {
    const { customer, order, init } = await pendingOrder();
    const reference = init.body.data.reference;
    const done = await customer.agent.post('/payments/mock/complete').send({ reference, outcome: 'success' });
    expect(done.status).toBe(200);
    expect(done.body.data.status).toBe('PAID');
    const verify = await customer.agent.post('/payments/verify').send({ reference });
    expect(verify.body.data).toMatchObject({ id: order.id, status: 'PAID' });
  });

  it('a failed mock payment leaves the order pending', async () => {
    const { customer, order, init } = await pendingOrder();
    const res = await customer.agent.post('/payments/mock/complete').send({ reference: init.body.data.reference, outcome: 'failed' });
    expect(res.body.data.status).toBe('PENDING');
    expect(await prisma.payment.findUnique({ where: { reference: init.body.data.reference } })).toMatchObject({ status: 'FAILED' });
    expect((await customer.agent.post(`/orders/${order.id}/pay`)).status).toBe(200);
  });

  it('another customer cannot complete or verify my payment', async () => {
    const { init } = await pendingOrder();
    const stranger = await loginAs();
    const reference = init.body.data.reference;
    expect((await stranger.agent.post('/payments/mock/complete').send({ reference, outcome: 'success' })).status).toBe(404);
    expect((await stranger.agent.post('/payments/verify').send({ reference })).status).toBe(404);
  });
});
