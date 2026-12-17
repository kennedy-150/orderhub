import { Link } from 'react-router';
import { AlertTriangle, Banknote, PackageCheck, ShoppingBag } from 'lucide-react';
import { formatNaira } from '@orderhub/shared';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { SalesChart } from '@/components/admin/SalesChart';
import { StatCard } from '@/components/admin/StatCard';
import { ErrorState } from '@/components/States';
import { useSales, useSummary } from '@/hooks/queries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function OverviewPage() {
  useDocumentTitle('Dashboard');
  const summary = useSummary();
  const sales = useSales();
  const s = summary.data;

  if (summary.isError) return <ErrorState error={summary.error} onRetry={() => summary.refetch()} />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Overview</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Orders today" value={s?.ordersToday} icon={ShoppingBag} loading={summary.isPending} />
        <StatCard label="Revenue (7 days)" value={s ? formatNaira(s.revenueWeekKobo) : undefined} icon={Banknote} hint="Paid orders only" loading={summary.isPending} />
        <StatCard label="Orders to fulfil" value={s?.ordersToFulfil} icon={PackageCheck} hint="Paid, preparing or out for delivery" loading={summary.isPending} />
        <StatCard label="Low-stock items" value={s?.lowStock.length} icon={AlertTriangle} hint="Fewer than 5 left" loading={summary.isPending} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader><CardTitle>Sales</CardTitle></CardHeader>
          <CardContent className="pb-6">
            {sales.isPending ? <Skeleton className="h-64 w-full" /> : sales.isError ? <ErrorState error={sales.error} onRetry={() => sales.refetch()} /> : <SalesChart data={sales.data} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Low stock</CardTitle></CardHeader>
          <CardContent className="pb-6">
            {summary.isPending ? (
              <Skeleton className="h-40 w-full" />
            ) : s && s.lowStock.length > 0 ? (
              <ul className="divide-y">
                {s.lowStock.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <Link to={`/admin/products?q=${encodeURIComponent(p.name)}`} className="hover:underline">{p.name}</Link>
                    <Badge variant={p.stock === 0 ? 'destructive' : 'warning'}>{p.stock} left</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">All products are well stocked.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
