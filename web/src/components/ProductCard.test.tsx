import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { makeProduct, renderWithProviders } from '@/test/utils';
import { ProductCard } from './ProductCard';

describe('ProductCard', () => {
  it('shows name, category and price in naira', () => {
    renderWithProviders(<ProductCard product={makeProduct()} onAdd={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Parboiled Rice 5kg' })).toBeInTheDocument();
    expect(screen.getByText('Grains')).toBeInTheDocument();
    expect(screen.getByText('₦8,500.00')).toBeInTheDocument();
  });

  it('calls onAdd with the product when "Add to cart" is clicked', async () => {
    const onAdd = vi.fn();
    const product = makeProduct();
    renderWithProviders(<ProductCard product={product} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole('button', { name: /add parboiled rice 5kg to cart/i }));
    expect(onAdd).toHaveBeenCalledWith(product);
  });

  it('disables the button when sold out and warns when stock is low', () => {
    const { unmount } = renderWithProviders(<ProductCard product={makeProduct({ stock: 0 })} onAdd={() => {}} />);
    expect(screen.getByRole('button', { name: /add .* to cart/i })).toBeDisabled();
    unmount();
    renderWithProviders(<ProductCard product={makeProduct({ stock: 3 })} onAdd={() => {}} />);
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  });
});
