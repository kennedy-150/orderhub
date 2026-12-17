import { Link, useParams } from 'react-router';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DELIVERY_METHOD_LABELS, DELIVERY_ZONE_LABELS, formatNaira } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OrderProgress } from '@/components/OrderProgress';
import { OrderTotals } from '@/components/OrderTotals';
import { EmptyState, ErrorState, LoadingState } from '@/components/States';
import { StatusBadge } from '@/components/StatusBadge';
import { useCancelOrder, useOrder, usePayOrder } from '@/hooks/queries';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ApiRequestError, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/utils';

/** Order tracking. Polls so the customer sees staff status changes without refreshing. */
export function OrderDetailPage() {
  const { id } = useParams();
  const order = useOrder(id);
  const { user } = useAuth();
  const pay = usePayOrder();
  const cancel = useCancelOrder();
  useDocumentTitle(order.data ? `Order ${order.data.reference}` : 'Order');

  if (order.isPending) return <LoadingState label="Loading your order…" />;
  if (order.isError) {
    if (order.error instanceof ApiRequestError && order.error.status === 404) {
      return <EmptyState title="Order not found" action={<Button asChild><Link to="/account">My orders</Link></Button>} />;
    }
    return <ErrorState error={order.error} onRetry={() => order.refetch()} />;
  }

  const o = order.data;
  const isOwner = user?.id === o.userId;
  const canPay = isOwner && o.status === 'PENDING';

  const handlePay = () =>
    pay.mutate(o.id, {
      onSuccess: (p) => window.location.assign(p.authorizationUrl),
      onError: (err) => toast.error(errorMessage(err)),
    });
  const handleCancel = () => {
    if (!window.confirm('Cancel this order? Items go back on the shelf.')) return;
    cancel.mutate(o.id, { onSuccess: () => toast.success('Order cancelled'), onError: (err) => toast.error(errorMessage(err)) });
  };

  return (
    <div className="space-y-6">
      <Link to={user?.role === 'CUSTOMER' ? '/account' : '/admin/orders'} className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm">
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to orders
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Order {o.reference}</h1>
          <p className="text-muted-foreground">Placed {formatDate(o.createdAt, true)}</p>
        </div>
        <StatusBadge status={o.status} />
      </div>

      <Card><CardContent className="py-6"><OrderProgress status={o.status} /></CardContent></Card>

      {canPay && (
        <div className="bg-accent/20 border-accent flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
          <p className="font-medium">This order is awaiting payment of {formatNaira(o.totalKobo)}.</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCancel} disabled={cancel.isPending}>Cancel order</Button>
            <Button onClick={handlePay} disabled={pay.isPending}>{pay.isPending && <Loader2 className="animate-spin" aria-hidden="true" />} Pay now</Button>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader><CardTitle>Items</CardTitle></CardHeader>
          <CardContent className="pb-6">
            <ul className="divide-y">
              {o.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-3">
                  <span>{item.qty} × {item.name}<span className="text-muted-foreground block text-xs">{formatNaira(item.unitPriceKobo)} each</span></span>
                  <span className="font-semibold tabular-nums">{formatNaira(item.lineTotalKobo)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card><CardHeader><CardTitle>Total</CardTitle></CardHeader><CardContent className="pb-6"><OrderTotals totals={o} /></CardContent></Card>
          <Card>
            <CardHeader><CardTitle>{DELIVERY_METHOD_LABELS[o.deliveryMethod]}</CardTitle></CardHeader>
            <CardContent className="text-muted-foreground space-y-1 pb-6 text-sm">
              <p className="text-foreground font-medium">{o.customerName}</p>
              <p>{o.phone} · {o.email}</p>
              {o.address && <p>{o.address}</p>}
              {o.deliveryZone && <p>{DELIVERY_ZONE_LABELS[o.deliveryZone]}</p>}
              {o.notes && <p className="italic">“{o.notes}”</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
