import { z } from 'zod';
import {
  DELIVERY_ZONES,
  ORDER_STATUSES,
  PRODUCT_SORTS,
  ROLES,
} from './types';
import { isValidNigerianPhone } from './utils';

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

const requiredText = (label: string, min = 1, max = 200) => {
  // An empty value says "is required"; a too-short one says how long it must be.
  const base = z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`);
  return (min > 1 ? base.min(min, `${label} must be at least ${min} characters`) : base).max(
    max,
    `${label} must be at most ${max} characters`,
  );
};

export const emailField = z
  .string({ error: 'Email is required' })
  .trim()
  .min(1, 'Email is required')
  .email('Enter a valid email address')
  .max(254);

export const phoneField = z
  .string({ error: 'Phone number is required' })
  .trim()
  .min(1, 'Phone number is required')
  .refine(isValidNigerianPhone, 'Enter a valid Nigerian phone number, e.g. 08031234567');

export const passwordField = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const kobo = (label: string) =>
  z
    .number({ error: `${label} is required` })
    .int(`${label} must be a whole number of kobo`)
    .positive(`${label} must be greater than 0`)
    .max(1_000_000_000, `${label} is too large`);

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export const createProductSchema = z.object({
  name: requiredText('Name', 2, 120),
  description: requiredText('Description', 10, 2000),
  priceKobo: kobo('Price'),
  stock: z
    .number({ error: 'Stock is required' })
    .int('Stock must be a whole number')
    .min(0, 'Stock cannot be negative')
    .max(100_000, 'Stock is too large'),
  categoryId: z.string({ error: 'Category is required' }).min(1, 'Category is required'),
  imageUrl: z.string().url('Image must be a valid URL').nullable().optional(),
  isActive: z.boolean().optional(),
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = createProductSchema.partial();
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const productQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  category: z.string().trim().min(1).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(PRODUCT_SORTS).default('newest'),
  includeInactive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});
export type ProductQuery = z.infer<typeof productQuerySchema>;

/* ------------------------------------------------------------------ */
/* Checkout and orders                                                 */
/* ------------------------------------------------------------------ */

const contactFields = {
  customerName: requiredText('Full name', 2, 100),
  phone: phoneField,
  email: emailField,
  notes: z.string().trim().max(500, 'Notes must be at most 500 characters').optional(),
};

/** Home delivery needs a zone and an address. */
const deliveryBranch = z.object({
  ...contactFields,
  deliveryMethod: z.literal('DELIVERY'),
  deliveryZone: z.enum(DELIVERY_ZONES, { error: 'Choose a delivery zone' }),
  address: z
    .string({ error: 'Delivery address is required' })
    .trim()
    .min(5, 'Delivery address is required')
    .max(300, 'Address must be at most 300 characters'),
});

/** Store pickup: no address or zone needed (they are ignored if sent). */
const pickupBranch = z.object({
  ...contactFields,
  deliveryMethod: z.literal('PICKUP'),
  deliveryZone: z.enum(DELIVERY_ZONES).optional(),
  address: z.string().trim().max(300).optional(),
});

/*
 * A discriminated union (rather than a refine) means every field error is reported
 * in one pass — the address error shows together with name/phone/email errors.
 */
export const checkoutSchema = z.discriminatedUnion('deliveryMethod', [deliveryBranch, pickupBranch], {
  error: 'Choose a delivery method',
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const orderLineSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  qty: z.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1').max(99),
});

/** What the client sends to POST /orders. Note: no prices — the server computes them. */
const orderItems = { items: z.array(orderLineSchema).min(1, 'Your cart is empty').max(50) };
export const placeOrderSchema = z.discriminatedUnion(
  'deliveryMethod',
  [deliveryBranch.extend(orderItems), pickupBranch.extend(orderItems)],
  { error: 'Choose a delivery method' },
);
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, { error: 'Choose a valid status' }),
});
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const orderQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
});
export type OrderQuery = z.infer<typeof orderQuerySchema>;

/* ------------------------------------------------------------------ */
/* Auth and users                                                      */
/* ------------------------------------------------------------------ */

export const signupSchema = z
  .object({
    name: requiredText('Full name', 2, 100),
    email: emailField,
    phone: phoneField.optional(),
    password: passwordField,
    confirmPassword: z.string({ error: 'Please confirm your password' }).min(1, 'Please confirm your password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: emailField,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const createStaffSchema = z.object({
  name: requiredText('Full name', 2, 100),
  email: emailField,
  phone: phoneField.optional(),
  password: passwordField,
  role: z.enum(['STAFF', 'ADMIN'], { error: 'Choose a role' }),
});
export type CreateStaffInput = z.infer<typeof createStaffSchema>;

export const updateUserSchema = z
  .object({
    role: z.enum(ROLES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => v.role !== undefined || v.isActive !== undefined, 'Nothing to update');
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const userQuerySchema = z.object({
  role: z.enum(ROLES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type UserQuery = z.infer<typeof userQuerySchema>;

/* ------------------------------------------------------------------ */
/* Payments, reports, params                                           */
/* ------------------------------------------------------------------ */

export const paymentReferenceSchema = z.object({
  reference: z.string().trim().min(1, 'Reference is required').max(100),
});

export const mockPaymentSchema = paymentReferenceSchema.extend({
  outcome: z.enum(['success', 'failed']),
});
export type MockPaymentInput = z.infer<typeof mockPaymentSchema>;

export const salesQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const idParamSchema = z.object({
  id: z.string().trim().min(1).max(100),
});
