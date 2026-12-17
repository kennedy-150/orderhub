import { Link, useNavigate } from 'react-router';
import type { FormikHelpers } from 'formik';
import { toast } from 'sonner';
import type { CheckoutInput } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { CheckoutForm, type CheckoutValues } from '@/components/CheckoutForm';
import { EmptyState } from '@/components/States';
import { useCart } from '@/context/CartContext';
import { usePayOrder, usePlaceOrder } from '@/hooks/queries';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ApiRequestError, errorMessage } from '@/lib/api';
import { applyServerErrors } from '@/lib/formik';

export function CheckoutPage() {
  useDocumentTitle('Checkout');
  const cart = useCart();
  const { user } = useAuth();
  const placeOrder = usePlaceOrder();
  const payOrder = usePayOrder();
  const navigate = useNavigate();

  if (cart.items.length === 0) {
    return <EmptyState title="Nothing to check out" description="Your cart is empty." action={<Button asChild><Link to="/products">Go shopping</Link></Button>} />;
  }

  const handleSubmit = async (input: CheckoutInput, helpers: FormikHelpers<CheckoutValues>) => {
    let orderId: string;
    try {
      const order = await placeOrder.mutateAsync({ ...input, items: cart.items.map((i) => ({ productId: i.productId, qty: i.qty })) });
      orderId = order.id;
    } catch (err) {
      if (!applyServerErrors(err, helpers)) {
        toast.error(err instanceof ApiRequestError && err.status === 409 ? `Stock changed: ${err.message}` : errorMessage(err));
      }
      return;
    }
    try {
      const payment = await payOrder.mutateAsync(orderId);
      cart.clear();
      // Paystack's hosted page (or the dev-mode test checkout).
      window.location.assign(payment.authorizationUrl);
    } catch (err) {
      // The order exists (stock is reserved), so the cart is done either way; it can be paid from the order page.
      cart.clear();
      toast.error(`Order placed, but we couldn't start payment: ${errorMessage(err)}`);
      navigate(`/orders/${orderId}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Checkout</h1>
        <p className="text-muted-foreground">{cart.count} item{cart.count === 1 ? '' : 's'} · prices are confirmed by our server when you place the order.</p>
      </div>
      <CheckoutForm
        subtotalKobo={cart.subtotalKobo}
        initialValues={{ customerName: user?.name ?? '', email: user?.email ?? '', phone: user?.phone?.replace(/^\+234/, '0') ?? '' }}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
