import { Form, Formik } from 'formik';
import { Loader2 } from 'lucide-react';
import { loginSchema, type LoginInput } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { zodValidator } from '@/lib/formik';
import { FormField } from './FormField';

interface LoginFormProps {
  onSubmit: (values: LoginInput) => Promise<void>;
  error?: string | null;
}

export function LoginForm({ onSubmit, error }: LoginFormProps) {
  return (
    <Formik<LoginInput> initialValues={{ email: '', password: '' }} validate={zodValidator<LoginInput>(loginSchema)} onSubmit={(values) => onSubmit(loginSchema.parse(values))}>
      {({ isSubmitting }) => (
        <Form noValidate className="grid gap-4" aria-label="Log in">
          {error && (
            <p role="alert" className="bg-destructive/10 text-destructive rounded-md p-3 text-sm">
              {error}
            </p>
          )}
          <FormField name="email" label="Email" type="email" autoComplete="email" />
          <FormField name="password" label="Password" type="password" autoComplete="current-password" />
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />} Log in
          </Button>
        </Form>
      )}
    </Formik>
  );
}
