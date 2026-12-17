import { Form, Formik } from 'formik';
import { Loader2 } from 'lucide-react';
import { createStaffSchema, type CreateStaffInput } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/FormField';
import { applyServerErrors, emptyToUndefined, zodValidator } from '@/lib/formik';

type StaffValues = { name: string; email: string; phone: string; password: string; role: 'STAFF' | 'ADMIN' };

export function StaffForm({ onSubmit }: { onSubmit: (input: CreateStaffInput) => Promise<unknown> }) {
  return (
    <Formik<StaffValues>
      initialValues={{ name: '', email: '', phone: '', password: '', role: 'STAFF' }}
      validate={zodValidator<StaffValues>(createStaffSchema)}
      onSubmit={async (values, helpers) => {
        try {
          await onSubmit(createStaffSchema.parse(emptyToUndefined(values)));
          helpers.resetForm();
        } catch (err) {
          applyServerErrors(err, helpers);
        }
      }}
    >
      {({ isSubmitting }) => (
        <Form noValidate className="grid gap-4 sm:grid-cols-2" aria-label="Add staff member">
          <FormField name="name" label="Full name" />
          <FormField name="email" label="Email" type="email" />
          <FormField name="phone" label="Phone (optional)" type="tel" />
          <FormField as="select" name="role" label="Role">
            <option value="STAFF">Staff — manage orders & stock</option>
            <option value="ADMIN">Admin — everything</option>
          </FormField>
          <FormField name="password" label="Temporary password" type="password" autoComplete="new-password" hint="Share it securely; at least 8 characters with a letter and a number." className="sm:col-span-2" />
          <div className="sm:col-span-2">
            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />} Create account</Button>
          </div>
        </Form>
      )}
    </Formik>
  );
}
