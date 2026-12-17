import { Form, Formik } from 'formik';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { signupSchema, type SignupInput } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader} from '@/components/ui/card';
import { FormField } from '@/components/FormField';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { errorMessage } from '@/lib/api';
import { applyServerErrors, emptyToUndefined, zodValidator } from '@/lib/formik';
import { safeNext } from '@/lib/utils';

type SignupValues = { name: string; email: string; phone: string; password: string; confirmPassword: string };

export function SignupPage() {
  useDocumentTitle('Create account');
  const { user, signup } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  if (user) return <Navigate to={safeNext(params.get('next'), '/')} replace />;

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <h1 className="text-2xl leading-none font-semibold">Create your account</h1>
        <CardDescription>Order faster, pay securely and track every delivery.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pb-6">
        <Formik<SignupValues>
          initialValues={{ name: '', email: '', phone: '', password: '', confirmPassword: '' }}
          validate={zodValidator<SignupValues>(signupSchema)}
          onSubmit={async (values, helpers) => {
            try {
              await signup.mutateAsync(signupSchema.parse(emptyToUndefined(values)) as SignupInput);
              toast.success('Welcome to OrderHub!');
              navigate(safeNext(params.get('next'), '/'), { replace: true });
            } catch (err) {
              if (!applyServerErrors(err, helpers)) helpers.setErrors({ email: errorMessage(err) });
            }
          }}
        >
          {({ isSubmitting }) => (
            <Form noValidate className="grid gap-4" aria-label="Sign up">
              <FormField name="name" label="Full name" autoComplete="name" />
              <FormField name="email" label="Email" type="email" autoComplete="email" />
              <FormField name="phone" label="Phone number (optional)" type="tel" autoComplete="tel" placeholder="08031234567" />
              <FormField name="password" label="Password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
              <FormField name="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" />
              <Button type="submit" size="lg" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />} Create account
              </Button>
            </Form>
          )}
        </Formik>
        <p className="text-muted-foreground text-center text-sm">
          Already have an account? <Link to="/login" className="text-primary font-semibold hover:underline">Log in</Link>
        </p>
      </CardContent>
    </Card>
  );
}
