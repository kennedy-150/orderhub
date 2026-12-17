import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatNaira } from '@orderhub/shared';
import { Header } from '@/components/layout/Header';
import { ProductGrid } from '@/components/ProductGrid';
import { CartPage } from '@/pages/CartPage';
import { makeProduct, renderWithProviders } from '@/test/utils';
import { CART_STORAGE_KEY, useCart } from './CartContext';

function Totals() {
  const cart = useCart();
  return <p data-testid="subtotal">{formatNaira(cart.subtotalKobo)}</p>;
}

const rice = makeProduct({ id: 'p1', name: 'Rice', priceKobo: 100000, stock: 5 });
const oil = makeProduct({ id: 'p2', name: 'Oil', priceKobo: 50000, stock: 5 });

describe('Cart state', () => {
  it('updates the header badge and subtotal as items are added', async () => {
    renderWithProviders(
      <>
        <Header />
        <ProductGrid products={[rice, oil]} />
        <Totals />
      </>,
      { user: null },
    );
    expect(screen.queryByTestId('cart-count')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add Rice to cart' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add Rice to cart' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add Oil to cart' }));
    expect(screen.getByTestId('cart-count')).toHaveTextContent('3');
    expect(screen.getByRole('button', { name: 'Open cart, 3 items' })).toBeInTheDocument();
    expect(screen.getByTestId('subtotal')).toHaveTextContent('₦2,500.00');
  });

  it('persists to localStorage so the cart survives a refresh', async () => {
    const { unmount } = renderWithProviders(<ProductGrid products={[rice]} />, { user: null });
    await userEvent.click(screen.getByRole('button', { name: 'Add Rice to cart' }));
    unmount();
    expect(JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '[]')).toEqual([expect.objectContaining({ productId: 'p1', qty: 1 })]);
    renderWithProviders(<Totals />);
    expect(screen.getByTestId('subtotal')).toHaveTextContent('₦1,000.00');
  });

  it('cart page changes quantities, removes lines and recalculates totals', async () => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([{ productId: 'p1', name: 'Rice', priceKobo: 100000, imageUrl: null, qty: 1, stock: 5 }]));
    renderWithProviders(<CartPage />, { user: null });
    expect(screen.getByTestId('order-total')).toHaveTextContent('₦1,075.00');
    await userEvent.click(screen.getByRole('button', { name: /increase quantity of rice/i }));
    expect(screen.getByTestId('order-total')).toHaveTextContent('₦2,150.00');
    await userEvent.click(screen.getByRole('button', { name: /remove rice from cart/i }));
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
  });

  it('ignores corrupted localStorage data', () => {
    localStorage.setItem(CART_STORAGE_KEY, '{"not":"a cart"}');
    renderWithProviders(<Totals />);
    expect(screen.getByTestId('subtotal')).toHaveTextContent('₦0.00');
  });
});
