import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import {
  computeTotals,
  isStaffRole,
  normalizeNigerianPhone,
  type OrderQuery,
  type OrderStatus,
  type PlaceOrderInput,
} from '@orderhub/shared';
import { AppError } from '../lib/AppError';
import { logger } from '../lib/logger';
import { sendMail, statusUpdateEmail } from '../lib/mailer';
import { pageMeta, paginate } from '../lib/pagination';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import { invalidateCategoryCache } from './category.service';
import { orderInclude } from './serializers';

const newReference = () => `OH-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

/** Merge duplicate lines so { p1: 1 }, { p1: 2 } becomes { p1: 3 }. */
function mergeLines(items: PlaceOrderInput['items']) {
  const map = new Map<string, number>();
  for (const { productId, qty } of items) map.set(productId, (map.get(productId) ?? 0) + qty);
  return [...map.entries()].map(([productId, qty]) => ({ productId, qty }));
}

/**
 * Places an order in one transaction: read prices from the DB, check stock,
 * decrement stock conditionally (so two buyers can't both get the last bag),
 * create the order and its items. Any failure rolls everything back.
 */
export async function placeOrder(userId: string, input: PlaceOrderInput) {
  const lines = mergeLines(input.items);

  const order = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: lines.map((l) => l.productId) }, isActive: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    const missing = lines.filter((l) => !byId.has(l.productId)).map((l) => l.productId);
    if (missing.length) {
      throw AppError.badRequest('Some products are no longer available', { missing }, 'PRODUCT_UNAVAILABLE');
    }

    for (const line of lines) {
      const product = byId.get(line.productId)!;
      // Conditional update: succeeds only if enough stock remains at this instant.
      const { count } = await tx.product.updateMany({
        where: { id: product.id, stock: { gte: line.qty } },
        data: { stock: { decrement: line.qty } },
      });
      if (count === 0) {
        const fresh = await tx.product.findUnique({ where: { id: product.id }, select: { stock: true } });
        throw AppError.conflict(
          `Only ${fresh?.stock ?? 0} of "${product.name}" left in stock`,
          { productId: product.id, requested: line.qty, available: fresh?.stock ?? 0 },
          'INSUFFICIENT_STOCK',
        );
      }
    }

    const items = lines.map((line) => {
      const p = byId.get(line.productId)!;
      return { productId: p.id, name: p.name, unitPriceKobo: p.priceKobo, qty: line.qty, lineTotalKobo: p.priceKobo * line.qty };
    });
    const subtotal = items.reduce((sum, i) => sum + i.lineTotalKobo, 0);
    const isDelivery = input.deliveryMethod === 'DELIVERY';
    const totals = computeTotals(subtotal, input.deliveryMethod, isDelivery ? input.deliveryZone : null);

    return tx.order.create({
      data: {
        reference: newReference(),
        userId,
        customerName: input.customerName,
        phone: normalizeNigerianPhone(input.phone),
        email: input.email.toLowerCase(),
        address: isDelivery ? (input.address ?? null) : null,
        deliveryMethod: input.deliveryMethod,
        deliveryZone: isDelivery ? (input.deliveryZone ?? null) : null,
        notes: input.notes || null,
        ...totals,
        items: { create: items },
      },
      include: orderInclude,
    });
  });

  invalidateCategoryCache();
  return order;
}

export async function listOrders(actor: AuthUser, query: OrderQuery) {
  const where: Prisma.OrderWhereInput = {
    ...(isStaffRole(actor.role) ? {} : { userId: actor.id }),
    ...(query.status ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { reference: { contains: query.q, mode: 'insensitive' } },
            { customerName: { contains: query.q, mode: 'insensitive' } },
            { email: { contains: query.q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  const [total, data] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, include: { items: true }, orderBy: { createdAt: 'desc' }, ...paginate(query.page, query.limit) }),
  ]);
  return { data, meta: pageMeta(query.page, query.limit, total) };
}

/** Customers only see their own orders; someone else's order is reported as 404, not 403. */
export async function getOrder(actor: AuthUser, id: string) {
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order || (!isStaffRole(actor.role) && order.userId !== actor.id)) throw AppError.notFound('Order');
  return order;
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw AppError.notFound('Order');
    if (order.status === status) return null;
    if (order.status === 'CANCELLED') {
      throw AppError.conflict('A cancelled order cannot be changed', undefined, 'ORDER_CANCELLED');
    }
    if (status === 'CANCELLED') {
      // Put the stock back, in the same transaction as the status change.
      for (const item of order.items) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
      }
    }
    return tx.order.update({ where: { id }, data: { status }, include: orderInclude });
  });

  // Same status as before: nothing changed, return the order as it is.
  if (!updated) return prisma.order.findUniqueOrThrow({ where: { id }, include: orderInclude });

  if (status === 'CANCELLED') invalidateCategoryCache();
  if (status === 'OUT_FOR_DELIVERY' || status === 'DELIVERED') {
    sendMail(statusUpdateEmail(updated)).catch((err) => logger.error({ err }, 'status email failed'));
  }
  return updated;
}

/** A customer may cancel their own order while it is still awaiting payment. */
export async function cancelOwnOrder(actor: AuthUser, id: string) {
  const order = await getOrder(actor, id);
  if (order.status !== 'PENDING') {
    throw AppError.conflict('Only orders awaiting payment can be cancelled', undefined, 'ORDER_NOT_CANCELLABLE');
  }
  return updateOrderStatus(id, 'CANCELLED');
}
