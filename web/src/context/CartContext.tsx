import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  addItem,
  cartCount,
  cartSubtotal,
  removeItem,
  setQty,
  type CartItem,
  type CartProduct,
} from '@orderhub/shared';
import { useLocalStorage } from '@/hooks/useLocalStorage';

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotalKobo: number;
  add: (product: CartProduct, qty?: number) => void;
  remove: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clear: () => void;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const isCart = (value: unknown): value is CartItem[] =>
  Array.isArray(value) &&
  value.every((i) => typeof i?.productId === 'string' && typeof i?.qty === 'number' && typeof i?.priceKobo === 'number');

export const CART_STORAGE_KEY = 'orderhub.cart.v1';

/** Cart state shared by the header badge, the drawer, the cart page and checkout. Persisted to localStorage. */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useLocalStorage<CartItem[]>(CART_STORAGE_KEY, [], isCart);
  const [isOpen, setOpen] = useState(false);

  const add = useCallback((product: CartProduct, qty = 1) => setItems((cart) => addItem(cart, product, qty)), [setItems]);
  const remove = useCallback((productId: string) => setItems((cart) => removeItem(cart, productId)), [setItems]);
  const updateQty = useCallback((productId: string, qty: number) => setItems((cart) => setQty(cart, productId, qty)), [setItems]);
  const clear = useCallback(() => setItems([]), [setItems]);

  const value = useMemo(
    () => ({ items, count: cartCount(items), subtotalKobo: cartSubtotal(items), add, remove, updateQty, clear, isOpen, setOpen }),
    [items, add, remove, updateQty, clear, isOpen],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
