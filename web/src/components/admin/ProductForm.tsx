import { Form, Formik } from 'formik';
import { Loader2 } from 'lucide-react';
import { createProductSchema, toKobo, updateProductSchema, type Category, type CreateProductInput, type Product, type UpdateProductInput } from '@orderhub/shared';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/FormField';
import { applyServerErrors, zodValidator } from '@/lib/formik';

export interface ProductFormValues {
  name: string;
  description: string;
  // Formik gives number inputs back as numbers once edited, and '' when empty.
  price: string | number;
  stock: string | number;
  categoryId: string;
  isActive: boolean;
}

/** Form values (naira, strings) → API input (kobo, numbers). */
function toProductInput(v: ProductFormValues): Partial<Record<keyof CreateProductInput, unknown>> {
  const num = (value: string | number) => {
    const s = String(value ?? '').trim();
    return s === '' || Number.isNaN(Number(s)) ? undefined : Number(s);
  };
  const naira = num(v.price);
  return {
    name: v.name,
    description: v.description,
    priceKobo: naira === undefined ? undefined : toKobo(naira),
    stock: num(v.stock),
    categoryId: v.categoryId || undefined,
    isActive: v.isActive,
  };
}

interface ProductFormProps {
  product?: Product;
  categories: Category[];
  canEditPrice: boolean;
  /** Receives a full CreateProductInput when adding, a (partial) UpdateProductInput when editing. */
  onSubmit: (input: UpdateProductInput) => Promise<unknown>;
  onCancel?: () => void;
}

/** Add/edit product, validated with the shared create/update product schemas. */
export function ProductForm({ product, categories, canEditPrice, onSubmit, onCancel }: ProductFormProps) {
  const schema = product ? updateProductSchema : createProductSchema;
  const initialValues: ProductFormValues = {
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product ? String(product.priceKobo / 100) : '',
    stock: product ? String(product.stock) : '',
    categoryId: product?.categoryId ?? '',
    isActive: product?.isActive ?? true,
  };

  return (
    <Formik<ProductFormValues>
      initialValues={initialValues}
      validate={zodValidator<ProductFormValues>(schema, { toInput: toProductInput, rename: { priceKobo: 'price' } })}
      onSubmit={async (values, helpers) => {
        try {
          await onSubmit(schema.parse(toProductInput(values)));
        } catch (err) {
          // The caller already showed a toast; map any field errors back onto the form.
          applyServerErrors(err, helpers, { priceKobo: 'price' });
        }
      }}
    >
      {({ isSubmitting, values, setFieldValue }) => (
        <Form noValidate className="grid gap-4" aria-label={product ? 'Edit product' : 'Add product'}>
          <FormField name="name" label="Name" />
          <FormField as="textarea" name="description" label="Description" rows={3} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              name="price"
              label="Price (₦)"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              disabled={!canEditPrice}
              hint={canEditPrice ? undefined : 'Only admins can change prices'}
            />
            <FormField name="stock" label="Stock" type="number" inputMode="numeric" min="0" step="1" />
          </div>
          <FormField as="select" name="categoryId" label="Category">
            <option value="">Choose a category…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </FormField>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={values.isActive} onChange={(e) => setFieldValue('isActive', e.target.checked)} className="accent-primary size-4" />
            Visible in the shop
          </label>
          <div className="flex justify-end gap-2 pt-2">
            {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />} {product ? 'Save changes' : 'Add product'}
            </Button>
          </div>
        </Form>
      )}
    </Formik>
  );
}
