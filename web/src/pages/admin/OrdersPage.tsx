import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { ORDER_STATUSES, orderStatusLabel, type Order, type OrderStatus } from '@orderhub/shared';
import { Card, CardContent } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OrdersTable } from '@/components/admin/OrdersTable';
import { Pagination } from '@/components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/States';
import { useOrders, useUpdateOrderStatus } from '@/hooks/queries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { errorMessage } from '@/lib/api';

export function OrdersPage() {
  useDocumentTitle('Orders');
  const [params, setParams] = useSearchParams();
  const status = (ORDER_STATUSES as readonly string[]).includes(params.get('status') ?? '') ? (params.get('status') as OrderStatus) : undefined;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim());
  const orders = useOrders({ status, page, limit: 20, q: q || undefined });
  const update = useUpdateOrderStatus();

  const handleStatusChange = (order: Order, next: OrderStatus) => {
    if (next === 'CANCELLED' && !window.confirm(`Cancel order ${order.reference}? Stock will be restored. This cannot be undone.`)) return;
    update.mutate(
      { id: order.id, status: next },
      {
        onSuccess: () => toast.success(`${order.reference} is now ${orderStatusLabel(next).toLowerCase()}`),
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Orders</h1>
      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <div className="grid gap-1.5">
          <Label htmlFor="order-search">Search</Label>
          <Input id="order-search" type="search" placeholder="Reference, name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="status-filter">Status</Label>
          <NativeSelect id="status-filter" value={status ?? ''} onChange={(e) => { setParams(e.target.value ? { status: e.target.value } : {}); setPage(1); }}>
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{orderStatusLabel(s)}</option>)}
          </NativeSelect>
        </div>
      </div>
      <Card>
        <CardContent className="py-4">
          {orders.isPending ? (
            <LoadingState label="Loading orders…" />
          ) : orders.isError ? (
            <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
          ) : orders.data.data.length === 0 ? (
            <EmptyState title="No orders match" description="Try another status or search." />
          ) : (
            <>
              <OrdersTable orders={orders.data.data} onStatusChange={handleStatusChange} pendingId={update.isPending ? update.variables?.id : null} />
              <Pagination meta={orders.data.meta} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
