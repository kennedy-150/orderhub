import type { CartItem, Product } from './types';

/** The product fields the cart needs. */
export type CartProduct = Pick<Product, 'id' | 'name' | 'priceKobo' | 'imageUrl' | 'stock'>;

/**
 * Pure cart functions: none of them mutate their input, they all return a new array.
 * Quantities are always clamped to 1..stock.
 */

export function addItem(cart: readonly CartItem[], product: CartProduct, qty = 1): CartItem[] {
  if (qty <= 0 || product.stock <= 0) return [...cart];
  const existing = cart.find((item) => item.productId === product.id);
  if (existing) {
    return cart.map((item) =>
      item.productId === product.id
        ? {
            ...item,
            name: product.name,
            priceKobo: product.priceKobo,
            imageUrl: product.imageUrl,
            stock: product.stock,
            qty: Math.min(item.qty + qty, product.stock),
          }
        : item,
    );
  }
  return [
    ...cart,
    {
      productId: product.id,
      name: product.name,
      priceKobo: product.priceKobo,
      imageUrl: product.imageUrl,
      stock: product.stock,
      qty: Math.min(qty, product.stock),
    },
  ];
}

export function removeItem(cart: readonly CartItem[], productId: string): CartItem[] {
  return cart.filter((item) => item.productId !== productId);
}

/** Set an exact quantity. A quantity of 0 or less removes the line. */
export function setQty(cart: readonly CartItem[], productId: string, qty: number): CartItem[] {
  if (qty <= 0) return removeItem(cart, productId);
  return cart.map((item) =>
    item.productId === productId ? { ...item, qty: Math.min(Math.floor(qty), item.stock) } : item,
  );
}

export function cartCount(cart: readonly CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

export function cartSubtotal(cart: readonly CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.priceKobo * item.qty, 0);
}
