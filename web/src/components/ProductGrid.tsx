import { toast } from 'sonner';
import type { Product } from '@orderhub/shared';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/context/CartContext';
import { ProductCard } from './ProductCard';

const gridClass = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

export function ProductGrid({ products }: { products: Product[] }) {
  const cart = useCart();
  const handleAdd = (product: Product) => {
    cart.add(product);
    toast.success(`${product.name} added to cart`, {
      action: { label: 'View cart', onClick: () => cart.setOpen(true) },
    });
  };
  return (
    <ul className={gridClass} aria-label="Products">
      {products.map((product) => (
        <li key={product.id} className="flex">
          <div className="flex w-full">
            <ProductCard product={product} onAdd={handleAdd} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={gridClass} role="status" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border">
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="space-y-3 p-4">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
