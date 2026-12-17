import { setIn, type FormikErrors, type FormikHelpers } from 'formik';
import type { z } from 'zod';
import { ApiRequestError } from './api';

/** Empty strings from inputs mean "not provided" — so optional fields validate correctly. */
export function emptyToUndefined<T extends object>(values: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, typeof v === 'string' && v.trim() === '' ? undefined : v]));
}

interface ValidatorOptions<V> {
  /** Map form values to the schema's input (e.g. naira → kobo). Defaults to emptyToUndefined. */
  toInput?: (values: V) => unknown;
  /** Rename schema paths to form field names, e.g. { priceKobo: 'price' }. */
  rename?: Record<string, string>;
}

/**
 * Turns a shared Zod schema into a Formik `validate` function, so the browser
 * validates with exactly the same rules as the API.
 */
export function zodValidator<V extends object>(schema: z.ZodType, options: ValidatorOptions<V> = {}) {
  return (values: V): FormikErrors<V> => {
    const input = options.toInput ? options.toInput(values) : emptyToUndefined(values);
    const result = schema.safeParse(input);
    if (result.success) return {};
    let errors: FormikErrors<V> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.map(String).join('.');
      const field = options.rename?.[path] ?? path;
      if (!field) continue;
      // Keep the first message per field.
      if (!(errors as Record<string, unknown>)[field]) errors = setIn(errors, field, issue.message);
    }
    return errors;
  };
}

/** Puts API 400 field errors back onto the form; returns true if any were applied. */
export function applyServerErrors<V>(err: unknown, helpers: Pick<FormikHelpers<V>, 'setErrors'>, rename: Record<string, string> = {}) {
  if (!(err instanceof ApiRequestError) || !Array.isArray(err.details)) return false;
  let errors: FormikErrors<V> = {};
  for (const d of err.details as Array<{ path?: string; message?: string }>) {
    if (d.path && d.message) errors = setIn(errors, rename[d.path] ?? d.path, d.message);
  }
  helpers.setErrors(errors);
  return Object.keys(errors).length > 0;
}
