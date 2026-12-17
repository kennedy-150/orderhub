import { createBrowserRouter, type RouteObject } from 'react-router';
import type { ComponentType } from 'react';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { RootLayout } from '@/components/layout/RootLayout';
import { AccountPage } from '@/pages/AccountPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { MockPaymentPage } from '@/pages/MockPaymentPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { OrderDetailPage } from '@/pages/OrderDetailPage';
import { PaymentCallbackPage } from '@/pages/PaymentCallbackPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { ProductsPage } from '@/pages/ProductsPage';
import { SignupPage } from '@/pages/SignupPage';

// The dashboard (and its charting library) is only downloaded by staff who open it.
const lazyPage = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K): RouteObject['lazy'] =>
  async () => ({ Component: (await load())[name] });

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'products/:id', element: <ProductDetailPage /> },
      { path: 'cart', element: <CartPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },
      {
        // Placing orders and paying are customer actions (see the permissions matrix).
        element: <ProtectedRoute roles={['CUSTOMER']} />,
        children: [
          { path: 'checkout', element: <CheckoutPage /> },
          { path: 'account', element: <AccountPage /> },
          { path: 'payment/mock', element: <MockPaymentPage /> },
          { path: 'payment/callback', element: <PaymentCallbackPage /> },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [{ path: 'orders/:id', element: <OrderDetailPage /> }],
      },
      {
        path: 'admin',
        element: <ProtectedRoute roles={['STAFF', 'ADMIN']} />,
        children: [
          {
            lazy: lazyPage(() => import('@/components/layout/AdminLayout'), 'AdminLayout'),
            children: [
              { index: true, lazy: lazyPage(() => import('@/pages/admin/OverviewPage'), 'OverviewPage') },
              { path: 'orders', lazy: lazyPage(() => import('@/pages/admin/OrdersPage'), 'OrdersPage') },
              { path: 'products', lazy: lazyPage(() => import('@/pages/admin/ProductsAdminPage'), 'ProductsAdminPage') },
              { path: 'customers', lazy: lazyPage(() => import('@/pages/admin/CustomersPage'), 'CustomersPage') },
              {
                path: 'staff',
                element: <ProtectedRoute roles={['ADMIN']} />,
                children: [{ index: true, lazy: lazyPage(() => import('@/pages/admin/StaffPage'), 'StaffPage') }],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
