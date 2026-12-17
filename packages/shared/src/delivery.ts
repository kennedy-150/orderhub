import type { DeliveryMethod, DeliveryZone } from './types';
import { vatOf } from './money';

/** Delivery fee per zone, in kobo. */
export const DELIVERY_FEES: Record<DeliveryZone, number> = {
  LAGOS_MAINLAND: 150_000,
  LAGOS_ISLAND: 200_000,
  LEKKI_AJAH: 250_000,
  IKORODU_EPE: 300_000,
};

export const DELIVERY_ZONE_LABELS: Record<DeliveryZone, string> = {
  LAGOS_MAINLAND: 'Lagos Mainland',
  LAGOS_ISLAND: 'Lagos Island / VI / Ikoyi',
  LEKKI_AJAH: 'Lekki / Ajah',
  IKORODU_EPE: 'Ikorodu / Epe',
};

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  DELIVERY: 'Home delivery',
  PICKUP: 'Store pickup',
};

export function deliveryFee(zone: DeliveryZone): number {
  return DELIVERY_FEES[zone];
}

export interface OrderTotals {
  subtotalKobo: number;
  vatKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
}

/**
 * The single source of truth for order pricing, used by the checkout summary
 * and by the API when it creates an order.
 */
export function computeTotals(
  subtotalKobo: number,
  method: DeliveryMethod,
  zone?: DeliveryZone | null,
): OrderTotals {
  const deliveryFeeKobo = method === 'DELIVERY' && zone ? deliveryFee(zone) : 0;
  const vatKobo = vatOf(subtotalKobo);
  return {
    subtotalKobo,
    vatKobo,
    deliveryFeeKobo,
    totalKobo: subtotalKobo + vatKobo + deliveryFeeKobo,
  };
}
