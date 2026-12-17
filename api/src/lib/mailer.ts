import { formatNaira, orderStatusLabel } from '@orderhub/shared';
import type { Order, OrderItem } from '@prisma/client';
import { env } from '../config/env';
import { logger } from './logger';

export interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** Outbox used by tests and the dev console fallback. */
export const sentMail: Mail[] = [];

/**
 * Sends with Resend when RESEND_API_KEY is set; otherwise logs the email so
 * development works without any provider. Never throws — email must not break orders.
 */
export async function sendMail(mail: Mail): Promise<void> {
  sentMail.push(mail);
  if (sentMail.length > 50) sentMail.shift();

  if (!env.RESEND_API_KEY) {
    logger.info({ to: mail.to, subject: mail.subject }, `[email:dev] ${mail.text}`);
    return;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
    });
    if (!res.ok) logger.error({ status: res.status, body: await res.text() }, 'Resend rejected email');
  } catch (err) {
    logger.error({ err }, 'Failed to send email');
  }
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

type OrderWithItems = Order & { items: OrderItem[] };

export function orderConfirmationEmail(order: OrderWithItems): Mail {
  const lines = order.items.map((i) => `${i.qty} × ${i.name} — ${formatNaira(i.lineTotalKobo)}`);
  const link = `${env.CLIENT_URL}/orders/${order.id}`;
  return {
    to: order.email,
    subject: `OrderHub: payment received for order ${order.reference}`,
    text: [
      `Hi ${order.customerName},`,
      `We've received your payment of ${formatNaira(order.totalKobo)} for order ${order.reference}.`,
      ...lines,
      `Track your order: ${link}`,
    ].join('\n'),
    html: `<p>Hi ${escapeHtml(order.customerName)},</p>
<p>We've received your payment of <strong>${formatNaira(order.totalKobo)}</strong> for order <strong>${escapeHtml(order.reference)}</strong>.</p>
<ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
<p><a href="${link}">Track your order</a></p>`,
  };
}

export function statusUpdateEmail(order: Order): Mail {
  const label = orderStatusLabel(order.status);
  const link = `${env.CLIENT_URL}/orders/${order.id}`;
  return {
    to: order.email,
    subject: `OrderHub: order ${order.reference} is ${label.toLowerCase()}`,
    text: `Hi ${order.customerName}, your order ${order.reference} is now: ${label}. Track it here: ${link}`,
    html: `<p>Hi ${escapeHtml(order.customerName)},</p><p>Your order <strong>${escapeHtml(order.reference)}</strong> is now: <strong>${label}</strong>.</p><p><a href="${link}">Track your order</a></p>`,
  };
}
