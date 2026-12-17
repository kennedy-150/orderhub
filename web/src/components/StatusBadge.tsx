import { orderStatusLabel, type OrderStatus } from '@orderhub/shared';
import { Badge } from '@/components/ui/badge';

const VARIANT: Record<OrderStatus, 'warning' | 'info' | 'violet' | 'accent' | 'success' | 'destructive'> = {
  PENDING: 'warning',
  PAID: 'info',
  PREPARING: 'violet',
  OUT_FOR_DELIVERY: 'accent',
  DELIVERED: 'success',
  CANCELLED: 'destructive',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={VARIANT[status]}>{orderStatusLabel(status)}</Badge>;
}
