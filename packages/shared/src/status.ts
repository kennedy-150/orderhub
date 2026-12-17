import type { OrderStatus, Role } from './types';

/** Exhaustive: adding a status to OrderStatus without a label here fails to compile. */
export function orderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'PENDING':
      return 'Awaiting payment';
    case 'PAID':
      return 'Paid';
    case 'PREPARING':
      return 'Preparing';
    case 'OUT_FOR_DELIVERY':
      return 'Out for delivery';
    case 'DELIVERED':
      return 'Delivered';
    case 'CANCELLED':
      return 'Cancelled';
    default: {
      const unreachable: never = status;
      return unreachable;
    }
  }
}

/** The happy path an order moves through (CANCELLED is off the path). */
export const ORDER_PROGRESS: readonly OrderStatus[] = [
  'PENDING',
  'PAID',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

/** Statuses that count as revenue (the customer has paid). */
export const REVENUE_STATUSES: readonly OrderStatus[] = [
  'PAID',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

/** Index on ORDER_PROGRESS, or -1 for a cancelled order. */
export function orderProgressIndex(status: OrderStatus): number {
  return ORDER_PROGRESS.indexOf(status);
}

export function isStaffRole(role: Role | undefined | null): boolean {
  return role === 'STAFF' || role === 'ADMIN';
}
