import { Link } from 'react-router';
import { ShoppingCart } from 'lucide-react';
import { formatNaira, type Product } from '@orderhub/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  onAdd: (product: Product) => void;
}

export function ProductCard({ product, onAdd }: ProductCardProps) {
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock < 5;

  return (
    <article className="group bg-card flex flex-col overflow-hidden rounded-xl border shadow-sm transition hover:-translate-y-0.5 hover:shadow-md motion-reduce:transform-none">
      <Link to={`/products/${product.id}`} className="relative block focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" tabIndex={-1} aria-hidden="true">
        <ProductImage name={product.name} imageUrl={product.imageUrl} decorative className="transition group-hover:scale-[1.02] motion-reduce:transform-none" />
        {lowStock && (
          <Badge variant="warning" className="absolute top-2 left-2">
            Only {product.stock} left
          </Badge>
        )}
        {soldOut && (
          <Badge variant="destructive" className="absolute top-2 left-2 bg-white">
            Sold out
          </Badge>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        {product.category && <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">{product.category.name}</p>}
        <h3 className="line-clamp-2 leading-snug font-semibold">
          <Link to={`/products/${product.id}`} className="hover:text-primary focus-visible:text-primary focus-visible:underline focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <p className="text-primary mt-auto text-lg font-bold">{formatNaira(product.priceKobo)}</p>
        <Button onClick={() => onAdd(product)} disabled={soldOut} aria-label={`Add ${product.name} to cart`}>
          <ShoppingCart aria-hidden="true" />
          {soldOut ? 'Sold out' : 'Add to cart'}
        </Button>
      </div>
    </article>
  );
}
