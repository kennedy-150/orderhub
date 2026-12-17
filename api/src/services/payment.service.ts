import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type { PaymentInit } from '@orderhub/shared';
import { env, paymentMode } from '../config/env';
import { AppError } from '../lib/AppError';
import { logger } from '../lib/logger';
import { orderConfirmationEmail, sendMail } from '../lib/mailer';
import * as paystack from '../lib/paystack';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import { getOrder } from './order.service';
import { orderInclude } from './serializers';

/** Starts a payment for a PENDING order and returns the URL to send the customer to. */
export async function initializePayment(actor: AuthUser, orderId: string): Promise<PaymentInit> {
  const order = await getOrder(actor, orderId);
  if (order.status !== 'PENDING') {
    throw AppError.conflict('This order is not awaiting payment', { status: order.status }, 'ORDER_NOT_PAYABLE');
  }

  // A fresh reference per attempt: Paystack rejects re-used references.
  const reference = `${order.reference}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  await prisma.payment.create({
    data: { orderId: order.id, reference, amountKobo: order.totalKobo, provider: paymentMode() },
  });

  if (paymentMode() === 'mock') {
    const url = new URL('/payment/mock', env.CLIENT_URL);
    url.searchParams.set('reference', reference);
    url.searchParams.set('orderId', order.id);
    return { authorizationUrl: url.toString(), reference, mode: 'mock' };
  }

  const callback = new URL('/payment/callback', env.CLIENT_URL);
  callback.searchParams.set('orderId', order.id);
  const data = await paystack.initializeTransaction({
    email: order.email,
    amountKobo: order.totalKobo,
    reference,
    callbackUrl: callback.toString(),
    metadata: { orderId: order.id, orderReference: order.reference },
  });
  return { authorizationUrl: data.authorization_url, reference, mode: 'paystack' };
}

interface ChargeResult {
  outcome: 'paid' | 'already_processed' | 'amount_mismatch';
}

/**
 * Marks a payment successful and its order PAID — idempotently. Called by the
 * webhook, by the verify endpoint and by the mock checkout, so all three share one code path.
 */
export async function processSuccessfulCharge(reference: string, amountKobo: number, raw?: unknown): Promise<ChargeResult> {
  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { reference }, include: { order: true } });
    if (!payment) throw AppError.notFound('Payment');
    if (payment.status === 'SUCCESS') return { outcome: 'already_processed' as const };

    if (amountKobo !== payment.order.totalKobo) {
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', raw: raw as Prisma.InputJsonValue } });
      logger.warn({ reference, amountKobo, expected: payment.order.totalKobo }, 'Payment amount mismatch');
      return { outcome: 'amount_mismatch' as const };
    }

    // Guarded update: if two webhooks race, only one flips the status.
    const { count } = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: 'SUCCESS' } },
      data: { status: 'SUCCESS', paidAt: new Date(), raw: raw as Prisma.InputJsonValue },
    });
    if (count === 0) return { outcome: 'already_processed' as const };

    if (payment.order.status === 'PENDING') {
      const order = await tx.order.update({ where: { id: payment.orderId }, data: { status: 'PAID' }, include: orderInclude });
      return { outcome: 'paid' as const, order };
    }
    logger.warn({ reference, status: payment.order.status }, 'Payment received for an order that is not pending — refund may be needed');
    return { outcome: 'paid' as const };
  });

  if ('order' in result && result.order) {
    sendMail(orderConfirmationEmail(result.order)).catch((err) => logger.error({ err }, 'confirmation email failed'));
  }
  return { outcome: result.outcome };
}

export async function markPaymentFailed(reference: string, raw?: unknown) {
  await prisma.payment.updateMany({
    where: { reference, status: 'PENDING' },
    data: { status: 'FAILED', raw: raw as Prisma.InputJsonValue },
  });
}

async function paymentForActor(actor: AuthUser, reference: string) {
  const payment = await prisma.payment.findUnique({ where: { reference } });
  if (!payment) throw AppError.notFound('Payment');
  await getOrder(actor, payment.orderId); // ownership check
  return payment;
}

/** Called by the callback page: asks Paystack directly instead of trusting the redirect. */
export async function verifyPayment(actor: AuthUser, reference: string) {
  const payment = await paymentForActor(actor, reference);
  if (payment.status === 'PENDING' && paymentMode() === 'paystack') {
    const tx = await paystack.verifyTransaction(reference);
    if (tx.status === 'success') await processSuccessfulCharge(reference, tx.amount, tx);
    else if (tx.status === 'failed' || tx.status === 'abandoned') await markPaymentFailed(reference, tx);
  }
  return getOrder(actor, payment.orderId);
}

/** Dev-mode checkout: lets you complete a payment without Paystack keys. */
export async function completeMockPayment(actor: AuthUser, reference: string, outcome: 'success' | 'failed') {
  if (paymentMode() !== 'mock') throw AppError.notFound('Route');
  const payment = await paymentForActor(actor, reference);
  if (outcome === 'success') {
    await processSuccessfulCharge(reference, payment.amountKobo, { mock: true, outcome });
  } else {
    await markPaymentFailed(reference, { mock: true, outcome });
  }
  return getOrder(actor, payment.orderId);
}

interface PaystackEvent {
  event: string;
  data: { reference: string; amount: number; status?: string };
}

export async function handleWebhook(rawBody: Buffer, signature: string | undefined) {
  if (!paystack.isValidWebhookSignature(rawBody, signature)) {
    throw new AppError(401, 'INVALID_SIGNATURE', 'Invalid webhook signature');
  }
  let event: PaystackEvent;
  try {
    event = JSON.parse(rawBody.toString('utf8')) as PaystackEvent;
  } catch {
    throw AppError.badRequest('Invalid webhook payload');
  }
  const reference = event.data?.reference;
  if (!reference) return { handled: false };

  const known = await prisma.payment.findUnique({ where: { reference }, select: { id: true } });
  if (!known) {
    logger.warn({ reference, event: event.event }, 'Webhook for unknown payment reference');
    return { handled: false };
  }
  if (event.event === 'charge.success') {
    const result = await processSuccessfulCharge(reference, event.data.amount, event.data);
    return { handled: true, ...result };
  }
  if (event.event === 'charge.failed') {
    await markPaymentFailed(reference, event.data);
    return { handled: true, outcome: 'failed' };
  }
  return { handled: false };
}
