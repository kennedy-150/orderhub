import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { isStaffRole, type LoginInput } from '@orderhub/shared';
import { Card, CardContent, CardDescription, CardHeader} from '@/components/ui/card';
import { LoginForm } from '@/components/LoginForm';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { errorMessage } from '@/lib/api';
import { safeNext } from '@/lib/utils';

export function LoginPage() {
  useDocumentTitle('Log in');
  const { user, login } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  if (user) return <Navigate to={safeNext(params.get('next'), isStaffRole(user.role) ? '/admin' : '/')} replace />;

  const handleSubmit = async (values: LoginInput) => {
    setError(null);
    try {
      const u = await login.mutateAsync(values);
      navigate(safeNext(params.get('next'), isStaffRole(u.role) ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <h1 className="text-2xl leading-none font-semibold">Welcome back</h1>
        <CardDescription>Log in to check out and track your orders.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pb-6">
        <LoginForm onSubmit={handleSubmit} error={error} />
        <p className="text-muted-foreground text-center text-sm">
          New to OrderHub? <Link to={`/signup${params.get('next') ? `?next=${encodeURIComponent(params.get('next')!)}` : ''}`} className="text-primary font-semibold hover:underline">Create an account</Link>
        </p>
      </CardContent>
    </Card>
  );
}
