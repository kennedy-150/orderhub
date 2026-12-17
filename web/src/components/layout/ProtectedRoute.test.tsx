import { screen } from '@testing-library/react';
import { makeUser, renderWithProviders } from '@/test/utils';
import { ProtectedRoute } from './ProtectedRoute';

const secret = <ProtectedRoute roles={['STAFF', 'ADMIN']}><p>Dashboard content</p></ProtectedRoute>;
const loginRoute = [{ path: '/login', element: <p>Login page</p> }];

describe('ProtectedRoute', () => {
  it('redirects guests to /login', async () => {
    const { router } = renderWithProviders(secret, { path: '/admin', route: '/admin', user: null, extraRoutes: loginRoute });
    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?next=%2Fadmin');
  });

  it('blocks a logged-in user with the wrong role', () => {
    renderWithProviders(secret, { path: '/admin', route: '/admin', user: makeUser({ role: 'CUSTOMER' }) });
    expect(screen.getByRole('heading', { name: /don't have access/i })).toBeInTheDocument();
    expect(screen.queryByText('Dashboard content')).not.toBeInTheDocument();
  });

  it('renders the page for an allowed role', () => {
    renderWithProviders(secret, { path: '/admin', route: '/admin', user: makeUser({ role: 'STAFF' }) });
    expect(screen.getByText('Dashboard content')).toBeInTheDocument();
  });
});
