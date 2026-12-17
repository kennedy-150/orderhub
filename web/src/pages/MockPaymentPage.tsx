import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { CreditCard, FlaskConical, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatNaira } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingState } from '@/components/States';
import { useOrder } from '@/hooks/queries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { api, errorMessage } from '@/lib/api';

/**
 * Dev-mode stand-in for Paystack's hosted checkout. The API only sends customers
 * here when no PAYSTACK_SECRET_KEY is configured (or PAYMENT_MODE=mock).
 */
export function MockPaymentPage() {
  useDocumentTitle('Test payment');
  const [params] = useSearchParams();
  const reference = params.get('reference') ?? '';
  const orderId = params.get('orderId') ?? '';
  const order = useOrder(orderId, false);
  const navigate = useNavigate();
  const [busy, setBusy] = useState<'success' | 'failed' | null>(null);

  const complete = async (outcome: 'success' | 'failed') => {
    setBusy(outcome);
    try {
      await api.completeMockPayment(reference, outcome);
      navigate(`/payment/callback?orderId=${encodeURIComponent(orderId)}&reference=${encodeURIComponent(reference)}`, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy(null);
    }
  };

  if (order.isPending) return <LoadingState />;

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader className="text-center">
        <p className="bg-accent/30 text-accent-foreground mx-auto flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
          <FlaskConical className="size-3.5" aria-hidden="true" /> Test mode — no real money moves
        </p>
        <CardTitle className="mt-3 text-2xl">Pay {order.data ? formatNaira(order.data.totalKobo) : ''}</CardTitle>
        <CardDescription>
          Order {order.data?.reference} · {order.data?.email}
          <br />
          Reference <code className="text-xs">{reference}</code>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 pb-6">
        <Button size="lg" className="w-full" onClick={() => complete('success')} disabled={busy !== null || !reference}>
          {busy === 'success' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <CreditCard aria-hidden="true" />} Simulate successful payment
        </Button>
        <Button size="lg" variant="outline" className="w-full" onClick={() => complete('failed')} disabled={busy !== null || !reference}>
          {busy === 'failed' && <Loader2 className="animate-spin" aria-hidden="true" />} Simulate failed payment
        </Button>
        <p className="text-muted-foreground text-center text-xs">Add PAYSTACK_SECRET_KEY to api/.env to use real Paystack test checkout instead.</p>
      </CardContent>
    </Card>
  );
}
