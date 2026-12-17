import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Search } from 'lucide-react';
import { PRODUCT_SORTS, type ProductSort } from '@orderhub/shared';
import { Input, NativeSelect } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/Pagination';
import { ProductGrid, ProductGridSkeleton } from '@/components/ProductGrid';
import { EmptyState, ErrorState } from '@/components/States';
import { Button } from '@/components/ui/button';
import { useCategories, useProducts } from '@/hooks/queries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const SORT_LABELS: Record<ProductSort, string> = { newest: 'Newest', price_asc: 'Price: low to high', price_desc: 'Price: high to low', name: 'Name A–Z' };

/** Catalogue. Search, category, sort and page live in the URL so results can be shared. */
export function ProductsPage() {
  useDocumentTitle('Shop');
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const sortParam = params.get('sort') as ProductSort | null;
  const sort: ProductSort = sortParam && PRODUCT_SORTS.includes(sortParam) ? sortParam : 'newest';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebouncedValue(search.trim(), 300);

  const update = (changes: Record<string, string | null>) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(changes)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      if (!('page' in changes)) next.delete('page');
      return next;
    }, { replace: true });
  };

  useEffect(() => {
    if ((params.get('q') ?? '') !== q) update({ q: q || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const categories = useCategories();
  const products = useProducts({ q: q || undefined, category: category || undefined, sort, page, limit: 12 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Shop</h1>
        <p className="text-muted-foreground">Everyday groceries and essentials, delivered.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]" role="search">
        <div className="grid gap-1.5">
          <Label htmlFor="search">Search products</Label>
          <div className="relative">
            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden="true" />
            <Input id="search" type="search" placeholder="e.g. rice, oil, detergent" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="category">Category</Label>
          <NativeSelect id="category" value={category} onChange={(e) => update({ category: e.target.value || null })}>
            <option value="">All categories</option>
            {categories.data?.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="sort">Sort by</Label>
          <NativeSelect id="sort" value={sort} onChange={(e) => update({ sort: e.target.value === 'newest' ? null : e.target.value })}>
            {PRODUCT_SORTS.map((s) => <option key={s} value={s}>{SORT_LABELS[s]}</option>)}
          </NativeSelect>
        </div>
      </div>

      <div aria-live="polite" aria-busy={products.isFetching}>
        {products.isPending ? (
          <ProductGridSkeleton />
        ) : products.isError ? (
          <ErrorState error={products.error} onRetry={() => products.refetch()} title="We couldn't load products" />
        ) : products.data.data.length === 0 ? (
          <EmptyState
            title="No products found"
            description="Try a different search or category."
            action={<Button variant="outline" onClick={() => { setSearch(''); update({ q: null, category: null }); }}>Clear filters</Button>}
          />
        ) : (
          <>
            <ProductGrid products={products.data.data} />
            <Pagination meta={products.data.meta} onPageChange={(p) => { update({ page: p > 1 ? String(p) : null }); window.scrollTo({ top: 0 }); }} />
          </>
        )}
      </div>
    </div>
  );
}
