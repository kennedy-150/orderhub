import { Link } from 'react-router';
import { formatNaira } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useCart } from '@/context/CartContext';
import { CartLine } from '../CartLine';
import { EmptyState } from '../States';

/** Slide-in cart drawer, opened from the header or an "Added to cart" toast. */
export function CartSheet() {
  const cart = useCart();
  const close = () => cart.setOpen(false);

  return (
    <Sheet open={cart.isOpen} onOpenChange={cart.setOpen}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Your cart</SheetTitle>
          <SheetDescription>{cart.count} item{cart.count === 1 ? '' : 's'}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4">
          {cart.items.length === 0 ? (
            <EmptyState title="Your cart is empty" description="Browse the shop and add a few things." action={<Button asChild onClick={close}><Link to="/products">Start shopping</Link></Button>} />
          ) : (
            <ul className="divide-y">
              {cart.items.map((item) => (
                <CartLine key={item.productId} item={item} onQtyChange={(q) => cart.updateQty(item.productId, q)} onRemove={() => cart.remove(item.productId)} onNavigate={close} />
              ))}
            </ul>
          )}
        </div>
        {cart.items.length > 0 && (
          <SheetFooter className="border-t">
            <div className="flex justify-between font-semibold">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatNaira(cart.subtotalKobo)}</span>
            </div>
            <p className="text-muted-foreground text-xs">VAT and delivery are calculated at checkout.</p>
            <Button asChild size="lg" onClick={close}><Link to="/checkout">Checkout</Link></Button>
            <Button asChild variant="outline" onClick={close}><Link to="/cart">View full cart</Link></Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
