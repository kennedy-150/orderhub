import { REVENUE_STATUSES, type ReportSummary, type SalesPoint } from '@orderhub/shared';
import { prisma } from '../lib/prisma';

const DAY = 24 * 60 * 60 * 1000;
const LOW_STOCK = 5;

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export async function summary(): Promise<ReportSummary> {
  const today = startOfDay(new Date());
  const weekAgo = new Date(today.getTime() - 6 * DAY);
  const [ordersToday, revenue, ordersToFulfil, lowStock] = await prisma.$transaction([
    prisma.order.count({ where: { createdAt: { gte: today } } }),
    prisma.order.aggregate({
      _sum: { totalKobo: true },
      where: { createdAt: { gte: weekAgo }, status: { in: [...REVENUE_STATUSES] } },
    }),
    prisma.order.count({ where: { status: { in: ['PAID', 'PREPARING', 'OUT_FOR_DELIVERY'] } } }),
    prisma.product.findMany({
      where: { isActive: true, stock: { lt: LOW_STOCK } },
      select: { id: true, name: true, stock: true },
      orderBy: { stock: 'asc' },
      take: 10,
    }),
  ]);
  return { ordersToday, revenueWeekKobo: revenue._sum.totalKobo ?? 0, ordersToFulfil, lowStock };
}

const dayKey = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/** Paid revenue and order count per day, with empty days filled in. Defaults to the last 14 days. */
export async function salesByDay(from?: Date, to?: Date): Promise<SalesPoint[]> {
  const end = startOfDay(to ?? new Date());
  const start = startOfDay(from ?? new Date(end.getTime() - 13 * DAY));
  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: start, lt: new Date(end.getTime() + DAY) }, status: { in: [...REVENUE_STATUSES] } },
    select: { createdAt: true, totalKobo: true },
  });

  const points = new Map<string, SalesPoint>();
  for (let t = start.getTime(); t <= end.getTime(); t += DAY) {
    const key = dayKey(new Date(t));
    points.set(key, { date: key, orders: 0, revenueKobo: 0 });
  }
  for (const o of orders) {
    const point = points.get(dayKey(o.createdAt));
    if (point) {
      point.orders += 1;
      point.revenueKobo += o.totalKobo;
    }
  }
  return [...points.values()];
}
