import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { formatNaira } from '@orderhub/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ProductImage } from '@/components/ProductImage';
import { QuantityPicker } from '@/components/QuantityPicker';
import { EmptyState, ErrorState } from '@/components/States';
import { useCart } from '@/context/CartContext';
import { useProduct } from '@/hooks/queries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ApiRequestError } from '@/lib/api';

export function ProductDetailPage() {
  const { id } = useParams();
  const product = useProduct(id);
  const cart = useCart();
  const [qty, setQty] = useState(1);
  useDocumentTitle(product.data?.name ?? 'Product');

  if (product.isPending) {
    return (
      <div className="grid gap-8 md:grid-cols-2" role="status" aria-label="Loading product">
        <Skeleton className="aspect-[4/3] w-full" />
        <div className="space-y-4"><Skeleton className="h-8 w-3/4" /><Skeleton className="h-6 w-1/3" /><Skeleton className="h-24 w-full" /></div>
      </div>
    );
  }
  if (product.isError) {
    if (product.error instanceof ApiRequestError && product.error.status === 404) {
      return <EmptyState title="Product not found" description="It may have been removed or the link is wrong." action={<Button asChild><Link to="/products">Back to shop</Link></Button>} />;
    }
    return <ErrorState error={product.error} onRetry={() => product.refetch()} />;
  }

  const p = product.data;
  const inCart = cart.items.find((i) => i.productId === p.id)?.qty ?? 0;
  const available = Math.max(0, p.stock - inCart);

  const handleAdd = () => {
    cart.add(p, qty);
    toast.success(`${qty} × ${p.name} added to cart`, { action: { label: 'View cart', onClick: () => cart.setOpen(true) } });
    setQty(1);
  };

  return (
    <div className="space-y-6">
      <Link to="/products" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"><ArrowLeft className="size-4" aria-hidden="true" /> Back to shop</Link>
      <article className="grid gap-8 md:grid-cols-2">
        <figure className="overflow-hidden rounded-2xl border">
          <ProductImage name={p.name} imageUrl={p.imageUrl} />
        </figure>
        <div className="space-y-5">
          {p.category && <Link to={`/products?category=${p.category.slug}`} className="text-primary text-sm font-semibold uppercase hover:underline">{p.category.name}</Link>}
          <h1 className="text-3xl font-bold">{p.name}</h1>
          <p className="text-primary text-3xl font-extrabold">{formatNaira(p.priceKobo)}</p>
          <p className="text-muted-foreground leading-relaxed">{p.description}</p>
          <p>
            {p.stock <= 0 ? <Badge variant="destructive">Out of stock</Badge> : p.stock < 5 ? <Badge variant="warning">Only {p.stock} left</Badge> : <Badge variant="success">In stock</Badge>}
            {inCart > 0 && <span className="text-muted-foreground ml-2 text-sm">{inCart} already in your cart</span>}
          </p>
          {available > 0 ? (
            <div className="flex flex-wrap items-center gap-3">
              <QuantityPicker value={Math.min(qty, available)} onChange={setQty} max={available} />
              <Button size="lg" onClick={handleAdd}><ShoppingCart aria-hidden="true" /> Add to cart</Button>
            </div>
          ) : p.stock > 0 ? (
            <p className="text-muted-foreground text-sm">You have all available stock in your cart.</p>
          ) : null}
        </div>
      </article>
    </div>
  );
}
