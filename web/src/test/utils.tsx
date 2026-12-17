import type { ReactElement, ReactNode } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import type { Order, Product, User } from '@orderhub/shared';
import { CartProvider } from '@/context/CartContext';
import { ME_KEY } from '@/hooks/useAuth';

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Parboiled Rice 5kg',
    slug: 'parboiled-rice-5kg',
    description: 'Stone-free rice.',
    priceKobo: 850000,
    stock: 10,
    imageUrl: null,
    isActive: true,
    categoryId: 'c1',
    category: { id: 'c1', name: 'Grains', slug: 'grains' },
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

export function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'o1',
    reference: 'OH-AAAA1111',
    userId: 'u1',
    status: 'PENDING',
    customerName: 'Ada Obi',
    phone: '+2348031234567',
    email: 'ada@example.com',
    address: '12 Allen Avenue',
    deliveryMethod: 'DELIVERY',
    deliveryZone: 'LAGOS_MAINLAND',
    notes: null,
    subtotalKobo: 100000,
    vatKobo: 7500,
    deliveryFeeKobo: 150000,
    totalKobo: 257500,
    items: [],
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
    ...overrides,
  };
}

export function makeUser(overrides: Partial<User> = {}): User {
  return { id: 'u1', name: 'Ada Obi', email: 'ada@example.com', phone: null, role: 'CUSTOMER', isActive: true, createdAt: '2026-12-01T00:00:00.000Z', ...overrides };
}

interface Options {
  route?: string;
  path?: string;
  /** Pre-seeds the auth query: a user, or null for a guest. Undefined leaves it to fetch. */
  user?: User | null;
  extraRoutes?: { path: string; element: ReactNode }[];
}

/** Renders with React Query, the cart and a memory router. */
export function renderWithProviders(ui: ReactElement, { route = '/', path = '/', user, extraRoutes = [] }: Options = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  if (user !== undefined) queryClient.setQueryData(ME_KEY, user);
  const router = createMemoryRouter(
    [{ path, element: ui }, ...extraRoutes],
    { initialEntries: [route] },
  );
  const result = render(
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <RouterProvider router={router} />
      </CartProvider>
    </QueryClientProvider>,
  );
  return { ...result, queryClient, router };
}

/** Minimal JSON Response for mocking fetch. */
export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}
