import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import { formatNaira } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useOrder } from '@/hooks/queries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { api } from '@/lib/api';

const TIMEOUT_MS = 30_000;

/**
 * Where Paystack sends the customer back. The redirect alone proves nothing, so we ask
 * the API to verify the reference, then poll the order until the webhook marks it PAID.
 */
export function PaymentCallbackPage() {
  useDocumentTitle('Payment');
  const [params] = useSearchParams();
  const orderId = params.get('orderId') ?? undefined;
  const reference = params.get('reference') ?? params.get('trxref');
  const [timedOut, setTimedOut] = useState(false);
  const verified = useRef(false);
  const order = useOrder(orderId, timedOut ? false : 2000);

  useEffect(() => {
    if (reference && !verified.current) {
      verified.current = true;
      api.verifyPayment(reference).catch(() => undefined);
    }
    const t = window.setTimeout(() => setTimedOut(true), TIMEOUT_MS);
    return () => window.clearTimeout(t);
  }, [reference]);

  const status = order.data?.status;
  const payment = order.data?.payments?.find((p) => p.reference === reference);
  const paid = status && status !== 'PENDING' && status !== 'CANCELLED';
  const declined = payment?.status === 'FAILED';
  const failed = !paid && (status === 'CANCELLED' || declined || (timedOut && status === 'PENDING'));

  return (
    <Card className="mx-auto max-w-lg">
      <CardContent className="flex flex-col items-center gap-4 py-10 text-center" aria-live="polite">
        {paid ? (
          <>
            <CheckCircle2 className="text-success size-14" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Payment successful</h1>
            <p className="text-muted-foreground">Thank you! Order {order.data?.reference} ({formatNaira(order.data?.totalKobo ?? 0)}) is confirmed. A receipt is on its way to your email.</p>
            <Button asChild size="lg"><Link to={`/orders/${orderId}`}>Track your order</Link></Button>
          </>
        ) : failed ? (
          <>
            {declined || status === 'CANCELLED' ? <XCircle className="text-destructive size-14" aria-hidden="true" /> : <Clock className="text-warning size-14" aria-hidden="true" />}
            <h1 className="text-2xl font-bold">{declined || status === 'CANCELLED' ? 'Payment not completed' : 'Still waiting for confirmation'}</h1>
            <p className="text-muted-foreground">
              {declined || status === 'CANCELLED'
                ? 'Your payment did not go through. You can try again from your order page.'
                : "We haven't received confirmation yet. If you were charged, your order will update automatically."}
            </p>
            {orderId && <Button asChild size="lg"><Link to={`/orders/${orderId}`}>Go to order</Link></Button>}
          </>
        ) : (
          <>
            <Loader2 className="text-primary size-14 animate-spin" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Confirming your payment…</h1>
            <p className="text-muted-foreground">This usually takes a few seconds. Please don't close this page.</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
