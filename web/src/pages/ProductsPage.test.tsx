import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { jsonResponse, makeProduct, renderWithProviders } from '@/test/utils';
import { ProductsPage } from './ProductsPage';

const products = [makeProduct({ id: 'p1', name: 'Parboiled Rice 5kg' }), makeProduct({ id: 'p2', name: 'Vegetable Oil 3L', priceKobo: 780000 })];

function mockApi(handler: (url: URL) => Response | Promise<Response>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => handler(new URL(String(input))));
}

const page = (data: unknown[]) => jsonResponse({ data, meta: { page: 1, limit: 12, total: data.length, totalPages: 1 } });

describe('Catalogue page', () => {
  it('shows skeletons, then products from the API', async () => {
    mockApi((url) => (url.pathname === '/categories' ? jsonResponse({ data: [] }) : page(products)));
    renderWithProviders(<ProductsPage />, { path: '/products', route: '/products', user: null });
    expect(screen.getByRole('status', { name: 'Loading products' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Parboiled Rice 5kg' })).toBeInTheDocument();
    expect(screen.getByText('₦7,800.00')).toBeInTheDocument();
  });

  it('sends the debounced search to the API and puts it in the URL', async () => {
    const fetchMock = mockApi((url) => {
      if (url.pathname === '/categories') return jsonResponse({ data: [] });
      const q = url.searchParams.get('q');
      return page(q ? products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())) : products);
    });
    const { router } = renderWithProviders(<ProductsPage />, { path: '/products', route: '/products', user: null });
    await screen.findByRole('heading', { name: 'Vegetable Oil 3L' });
    await userEvent.type(screen.getByLabelText('Search products'), 'rice');
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Vegetable Oil 3L' })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Parboiled Rice 5kg' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=rice');
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('q=rice'))).toBe(true);
  });

  it('shows an empty state when nothing matches', async () => {
    mockApi((url) => (url.pathname === '/categories' ? jsonResponse({ data: [] }) : page([])));
    renderWithProviders(<ProductsPage />, { path: '/products', route: '/products?q=zzz', user: null });
    expect(await screen.findByText('No products found')).toBeInTheDocument();
  });

  it('shows an error with a working retry when the API is unreachable', async () => {
    let fail = true;
    mockApi((url) => {
      if (url.pathname === '/categories') return jsonResponse({ data: [] });
      if (fail) throw new TypeError('Failed to fetch');
      return page(products);
    });
    renderWithProviders(<ProductsPage />, { path: '/products', route: '/products', user: null });
    expect(await screen.findByText("We couldn't load products")).toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('heading', { name: 'Parboiled Rice 5kg' })).toBeInTheDocument();
  });
});
