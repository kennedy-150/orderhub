import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { makeProduct } from '@/test/utils';
import { ProductForm } from './ProductForm';

const categories = [{ id: 'c1', name: 'Grains', slug: 'grains' }];

describe('ProductForm', () => {
  it('rejects a negative price and an empty name', async () => {
    const onSubmit = vi.fn();
    render(<ProductForm categories={categories} canEditPrice onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Price (₦)'), '-5');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    expect(await screen.findByText('Price must be greater than 0')).toBeInTheDocument();
    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('converts naira to kobo on submit', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ProductForm categories={categories} canEditPrice onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Name'), 'Ofada Rice 2kg');
    await userEvent.type(screen.getByLabelText('Description'), 'Local unpolished rice.');
    await userEvent.type(screen.getByLabelText('Price (₦)'), '4200.50');
    await userEvent.type(screen.getByLabelText('Stock'), '12');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'c1');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ name: 'Ofada Rice 2kg', priceKobo: 420050, stock: 12, categoryId: 'c1', isActive: true });
  });

  it('locks the price field for staff when editing', () => {
    render(<ProductForm product={makeProduct()} categories={categories} canEditPrice={false} onSubmit={vi.fn()} />);
    expect(screen.getByLabelText('Price (₦)')).toBeDisabled();
    expect(screen.getByLabelText('Price (₦)')).toHaveValue(8500);
    expect(screen.getByText('Only admins can change prices')).toBeInTheDocument();
  });
});
