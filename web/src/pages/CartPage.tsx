import { Link } from 'react-router';
import { computeTotals } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CartLine } from '@/components/CartLine';
import { OrderTotals } from '@/components/OrderTotals';
import { EmptyState } from '@/components/States';
import { useCart } from '@/context/CartContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function CartPage() {
  useDocumentTitle('Cart');
  const cart = useCart();

  if (cart.items.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Your cart</h1>
        <EmptyState title="Your cart is empty" description="Add something you love from the shop." action={<Button asChild><Link to="/products">Start shopping</Link></Button>} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Your cart</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y rounded-xl border px-4" aria-label="Cart items">
          {cart.items.map((item) => (
            <CartLine key={item.productId} item={item} onQtyChange={(q) => cart.updateQty(item.productId, q)} onRemove={() => cart.remove(item.productId)} />
          ))}
        </ul>
        <Card className="h-fit">
          <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
          <CardContent className="space-y-4 pb-6">
            <OrderTotals totals={computeTotals(cart.subtotalKobo, 'PICKUP')} deliveryLabel="Delivery (chosen at checkout)" />
            <Button asChild size="lg" className="w-full"><Link to="/checkout">Proceed to checkout</Link></Button>
            <Button variant="ghost" className="w-full" onClick={cart.clear}>Clear cart</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
