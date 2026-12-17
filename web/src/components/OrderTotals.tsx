import { formatNaira, type OrderTotals as Totals } from '@orderhub/shared';
import { Separator } from '@/components/ui/separator';

export function OrderTotals({ totals, deliveryLabel = 'Delivery' }: { totals: Totals; deliveryLabel?: string }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd className="tabular-nums">{formatNaira(totals.subtotalKobo)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted-foreground">VAT (7.5%)</dt>
        <dd className="tabular-nums">{formatNaira(totals.vatKobo)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted-foreground">{deliveryLabel}</dt>
        <dd className="tabular-nums">{totals.deliveryFeeKobo ? formatNaira(totals.deliveryFeeKobo) : 'Free'}</dd>
      </div>
      <Separator />
      <div className="flex justify-between text-base font-bold">
        <dt>Total</dt>
        <dd className="tabular-nums" data-testid="order-total">
          {formatNaira(totals.totalKobo)}
        </dd>
      </div>
    </dl>
  );
}
