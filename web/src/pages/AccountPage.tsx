import { useState } from 'react';
import { Link } from 'react-router';
import { formatNaira } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader} from '@/components/ui/card';
import { Pagination } from '@/components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/States';
import { StatusBadge } from '@/components/StatusBadge';
import { useOrders } from '@/hooks/queries';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils';

export function AccountPage() {
  useDocumentTitle('My account');
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const orders = useOrders({ page, limit: 10 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Hi, {user?.name.split(' ')[0]}</h1>
        <p className="text-muted-foreground">{user?.email}{user?.phone ? ` · ${user.phone}` : ''}</p>
      </div>
      <Card>
        <CardHeader><h2 className="leading-none font-semibold">My orders</h2></CardHeader>
        <CardContent className="pb-6">
          {orders.isPending ? (
            <LoadingState />
          ) : orders.isError ? (
            <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
          ) : orders.data.data.length === 0 ? (
            <EmptyState title="No orders yet" action={<Button asChild><Link to="/products">Start shopping</Link></Button>} />
          ) : (
            <>
              <ul className="divide-y">
                {orders.data.data.map((o) => (
                  <li key={o.id}>
                    <Link to={`/orders/${o.id}`} className="hover:bg-muted/50 -mx-2 flex flex-wrap items-center justify-between gap-3 rounded-md px-2 py-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                      <span>
                        <span className="block font-semibold">{o.reference}</span>
                        <span className="text-muted-foreground text-sm">{formatDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.qty, 0)} items</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <StatusBadge status={o.status} />
                        <span className="font-semibold tabular-nums">{formatNaira(o.totalKobo)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Pagination meta={orders.data.meta} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
