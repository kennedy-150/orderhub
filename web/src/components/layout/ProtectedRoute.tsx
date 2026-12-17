import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import type { Role } from '@orderhub/shared';
import { useAuth } from '@/hooks/useAuth';
import { LoadingState } from '../States';

interface ProtectedRouteProps {
  roles?: Role[];
  children?: ReactNode;
}

/**
 * Sends guests to /login (and back afterwards) and blocks wrong roles.
 * This is only for UX — the API enforces every permission itself.
 */
export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <LoadingState label="Checking your session…" />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-2xl font-bold">You don't have access to this page</h1>
        <p className="text-muted-foreground mt-2">This area is for {roles.map((r) => r.toLowerCase()).join(' or ')} accounts.</p>
      </div>
    );
  }
  return children ?? <Outlet />;
}
