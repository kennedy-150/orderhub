import { Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { formatNaira, type CartItem } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { ProductImage } from './ProductImage';
import { QuantityPicker } from './QuantityPicker';

interface CartLineProps {
  item: CartItem;
  onQtyChange: (qty: number) => void;
  onRemove: () => void;
  onNavigate?: () => void;
}

export function CartLine({ item, onQtyChange, onRemove, onNavigate }: CartLineProps) {
  return (
    <li className="flex gap-3 py-4">
      <div className="w-20 shrink-0 overflow-hidden rounded-md border">
        <ProductImage name={item.name} imageUrl={item.imageUrl} decorative />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/products/${item.productId}`} onClick={onNavigate} className="line-clamp-2 text-sm font-medium hover:underline">
            {item.name}
          </Link>
          <Button variant="ghost" size="icon" className="size-8 shrink-0" onClick={onRemove} aria-label={`Remove ${item.name} from cart`}>
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
        <div className="flex items-center justify-between gap-2">
          <QuantityPicker value={item.qty} onChange={onQtyChange} max={item.stock} size="sm" label={`Quantity of ${item.name}`} />
          <span className="font-semibold tabular-nums">{formatNaira(item.priceKobo * item.qty)}</span>
        </div>
      </div>
    </li>
  );
}
