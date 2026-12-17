import { Form, Formik, type FormikHelpers } from 'formik';
import { Loader2, Lock } from 'lucide-react';
import {
  checkoutSchema,
  computeTotals,
  DELIVERY_FEES,
  DELIVERY_ZONE_LABELS,
  DELIVERY_ZONES,
  formatNaira,
  type CheckoutInput,
} from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { zodValidator, emptyToUndefined } from '@/lib/formik';
import { FormField } from './FormField';
import { OrderTotals } from './OrderTotals';

export interface CheckoutValues {
  customerName: string;
  phone: string;
  email: string;
  deliveryMethod: 'DELIVERY' | 'PICKUP';
  deliveryZone: string;
  address: string;
  notes: string;
}

interface CheckoutFormProps {
  subtotalKobo: number;
  initialValues?: Partial<CheckoutValues>;
  onSubmit: (input: CheckoutInput, helpers: FormikHelpers<CheckoutValues>) => Promise<void> | void;
}

const defaults: CheckoutValues = { customerName: '', phone: '', email: '', deliveryMethod: 'DELIVERY', deliveryZone: '', address: '', notes: '' };

/** Formik form validated by the shared checkoutSchema — the same rules the API applies. */
export function CheckoutForm({ subtotalKobo, initialValues, onSubmit }: CheckoutFormProps) {
  return (
    <Formik<CheckoutValues>
      initialValues={{ ...defaults, ...initialValues }}
      validate={zodValidator<CheckoutValues>(checkoutSchema)}
      onSubmit={(values, helpers) => onSubmit(checkoutSchema.parse(emptyToUndefined(values)), helpers)}
    >
      {({ values, isSubmitting, setFieldValue }) => {
        const zone = DELIVERY_ZONES.find((z) => z === values.deliveryZone);
        const totals = computeTotals(subtotalKobo, values.deliveryMethod, zone);
        return (
          <Form noValidate className="grid gap-8 lg:grid-cols-[1fr_340px]" aria-label="Checkout">
            <div className="space-y-6">
              <fieldset className="grid gap-4 sm:grid-cols-2">
                <legend className="mb-2 text-lg font-semibold">Contact details</legend>
                <FormField name="customerName" label="Full name" autoComplete="name" className="sm:col-span-2" />
                <FormField name="phone" label="Phone number" type="tel" autoComplete="tel" inputMode="tel" placeholder="08031234567" />
                <FormField name="email" label="Email" type="email" autoComplete="email" />
              </fieldset>

              <fieldset className="space-y-3">
                <legend className="mb-2 text-lg font-semibold">Delivery method</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(['DELIVERY', 'PICKUP'] as const).map((method) => (
                    <Label key={method} className="has-[:checked]:border-primary has-[:checked]:bg-secondary flex cursor-pointer items-start gap-3 rounded-lg border p-4 leading-snug">
                      <input type="radio" name="deliveryMethod" value={method} checked={values.deliveryMethod === method} onChange={() => setFieldValue('deliveryMethod', method)} className="accent-primary mt-0.5 size-4" />
                      <span>
                        <span className="block font-semibold">{method === 'DELIVERY' ? 'Home delivery' : 'Store pickup'}</span>
                        <span className="text-muted-foreground text-xs">{method === 'DELIVERY' ? 'Same day in Lagos, fee by zone' : 'Free · 14 Market Road, Yaba'}</span>
                      </span>
                    </Label>
                  ))}
                </div>
              </fieldset>

              {values.deliveryMethod === 'DELIVERY' && (
                <div className="grid gap-4">
                  <FormField as="select" name="deliveryZone" label="Delivery zone">
                    <option value="">Choose your area…</option>
                    {DELIVERY_ZONES.map((z) => <option key={z} value={z}>{DELIVERY_ZONE_LABELS[z]} — {formatNaira(DELIVERY_FEES[z])}</option>)}
                  </FormField>
                  <FormField as="textarea" name="address" label="Delivery address" autoComplete="street-address" rows={3} placeholder="House number, street, area, landmark" />
                </div>
              )}
              <FormField as="textarea" name="notes" label="Order notes (optional)" rows={2} placeholder="e.g. call when you arrive" />
            </div>

            <aside className="bg-card h-fit space-y-4 rounded-xl border p-6 shadow-sm" aria-label="Order summary">
              <h2 className="text-lg font-semibold">Order summary</h2>
              <OrderTotals totals={totals} />
              <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Lock aria-hidden="true" />}
                {isSubmitting ? 'Placing order…' : `Pay ${formatNaira(totals.totalKobo)}`}
              </Button>
              <p className="text-muted-foreground text-center text-xs">You'll be redirected to Paystack to pay securely.</p>
            </aside>
          </Form>
        );
      }}
    </Formik>
  );
}
