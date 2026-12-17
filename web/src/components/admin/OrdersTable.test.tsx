import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { OrdersPage } from '@/pages/admin/OrdersPage';
import { jsonResponse, makeOrder, makeUser, renderWithProviders } from '@/test/utils';
import { OrdersTable } from './OrdersTable';

const orders = [
  makeOrder({ id: 'o1', reference: 'OH-PAID0001', status: 'PAID' }),
  makeOrder({ id: 'o2', reference: 'OH-PEND0002', status: 'PENDING' }),
  makeOrder({ id: 'o3', reference: 'OH-CANC0003', status: 'CANCELLED' }),
];

describe('OrdersTable', () => {
  it('lists orders with customer, naira total and status', () => {
    renderWithProviders(<OrdersTable orders={orders} onStatusChange={() => {}} />);
    expect(screen.getAllByTestId('order-row')).toHaveLength(3);
    expect(screen.getAllByText('₦2,575.00')).toHaveLength(3);
    expect(screen.getByText('Awaiting payment', { selector: 'span' })).toBeInTheDocument();
  });

  it('calls onStatusChange from the status select, and locks cancelled orders', async () => {
    const onStatusChange = vi.fn();
    renderWithProviders(<OrdersTable orders={orders} onStatusChange={onStatusChange} />);
    await userEvent.selectOptions(screen.getByLabelText('Status for order OH-PAID0001'), 'PREPARING');
    expect(onStatusChange).toHaveBeenCalledWith(orders[0], 'PREPARING');
    expect(screen.getByLabelText('Status for order OH-CANC0003')).toBeDisabled();
  });
});

describe('Admin orders page', () => {
  it('filters by status through the API query string', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = new URL(String(input));
      const status = url.searchParams.get('status');
      const data = status ? orders.filter((o) => o.status === status) : orders;
      return jsonResponse({ data, meta: { page: 1, limit: 20, total: data.length, totalPages: 1 } });
    });
    renderWithProviders(<OrdersPage />, { path: '/admin/orders', route: '/admin/orders', user: makeUser({ role: 'STAFF' }) });
    expect(await screen.findAllByTestId('order-row')).toHaveLength(3);

    await userEvent.selectOptions(screen.getByLabelText('Status', { selector: 'select' }), 'PAID');
    await waitFor(() => expect(screen.getAllByTestId('order-row')).toHaveLength(1));
    expect(screen.getByText('OH-PAID0001')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(expect.objectContaining({ search: expect.stringContaining('status=PAID') }), expect.anything());
  });

  it('shows an error state with retry when the API is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    renderWithProviders(<OrdersPage />, { path: '/admin/orders', route: '/admin/orders', user: makeUser({ role: 'STAFF' }) });
    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot reach the orderhub server/i);
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});
