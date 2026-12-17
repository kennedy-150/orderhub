import { Link } from 'react-router';
import { formatNaira, ORDER_STATUSES, orderStatusLabel, type Order, type OrderStatus } from '@orderhub/shared';
import { NativeSelect } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDate } from '@/lib/utils';

interface OrdersTableProps {
  orders: Order[];
  onStatusChange: (order: Order, status: OrderStatus) => void;
  pendingId?: string | null;
}

export function OrdersTable({ orders, onStatusChange, pendingId }: OrdersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Update status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id} data-testid="order-row">
            <TableCell className="font-medium">
              <Link to={`/orders/${order.id}`} className="text-primary hover:underline">{order.reference}</Link>
            </TableCell>
            <TableCell>
              {order.customerName}
              <span className="text-muted-foreground block text-xs">{order.phone}</span>
            </TableCell>
            <TableCell className="text-right font-semibold tabular-nums">{formatNaira(order.totalKobo)}</TableCell>
            <TableCell><StatusBadge status={order.status} /></TableCell>
            <TableCell className="whitespace-nowrap">{formatDate(order.createdAt, true)}</TableCell>
            <TableCell>
              <NativeSelect
                aria-label={`Status for order ${order.reference}`}
                value={order.status}
                disabled={order.status === 'CANCELLED' || pendingId === order.id}
                onChange={(e) => onStatusChange(order, e.target.value as OrderStatus)}
                className="h-9 min-w-44"
              >
                {ORDER_STATUSES.map((s) => <option key={s} value={s}>{orderStatusLabel(s)}</option>)}
              </NativeSelect>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
