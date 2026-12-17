import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatNaira, type Product } from '@orderhub/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductDialog } from '@/components/admin/ProductDialog';
import { Pagination } from '@/components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/States';
import { useDeleteProduct, useProducts } from '@/hooks/queries';
import { useAuth } from '@/hooks/useAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { errorMessage } from '@/lib/api';

export function ProductsAdminPage() {
  useDocumentTitle('Manage products');
  const { isAdmin } = useAuth();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim());
  const products = useProducts({ q: q || undefined, page, limit: 15, sort: 'name', includeInactive: true });
  const remove = useDeleteProduct();
  const [dialog, setDialog] = useState<{ open: boolean; product?: Product }>({ open: false });

  const handleDelete = (p: Product) => {
    if (!window.confirm(`Remove "${p.name}" from the shop? Past orders keep their records.`)) return;
    remove.mutate(p.id, { onSuccess: () => toast.success('Product removed'), onError: (err) => toast.error(errorMessage(err)) });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Products</h1>
        <Button onClick={() => setDialog({ open: true })}><Plus aria-hidden="true" /> Add product</Button>
      </div>
      <div className="grid max-w-md gap-1.5">
        <Label htmlFor="product-search">Search products</Label>
        <Input id="product-search" type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>
      <Card>
        <CardContent className="py-4">
          {products.isPending ? (
            <LoadingState />
          ) : products.isError ? (
            <ErrorState error={products.error} onRetry={() => products.refetch()} />
          ) : products.data.data.length === 0 ? (
            <EmptyState title="No products found" />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead><span className="sr-only">Actions</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.data.data.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="text-muted-foreground">{p.category?.name}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNaira(p.priceKobo)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {p.stock < 5 ? <Badge variant={p.stock === 0 ? 'destructive' : 'warning'}>{p.stock}</Badge> : p.stock}
                      </TableCell>
                      <TableCell>{p.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="outline">Hidden</Badge>}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => setDialog({ open: true, product: p })} aria-label={`Edit ${p.name}`}><Pencil aria-hidden="true" /> Edit</Button>
                        {isAdmin && p.isActive && (
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(p)} aria-label={`Remove ${p.name}`}><Trash2 aria-hidden="true" /></Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination meta={products.data.meta} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
      <ProductDialog open={dialog.open} product={dialog.product} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
    </div>
  );
}
