import { z } from 'zod';
import {
  createProductSchema,
  createStaffSchema,
  loginSchema,
  mockPaymentSchema,
  paymentReferenceSchema,
  placeOrderSchema,
  signupSchema,
  updateOrderStatusSchema,
  updateProductSchema,
  updateUserSchema,
} from '@orderhub/shared';
import { env } from '../config/env';

/** Request body JSON schemas are generated from the same Zod schemas the API validates with. */
const body = (schema: z.ZodType) => ({
  required: true,
  content: { 'application/json': { schema: z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }) } },
});

const errorResponse = { description: 'Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } };
const ok = (description = 'OK') => ({ description });
const responses = (success: string, codes: number[]) => ({
  [success]: ok(),
  ...Object.fromEntries(codes.map((c) => [String(c), errorResponse])),
});
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const q = (name: string, schema: object, description?: string) => ({ name, in: 'query', required: false, schema, description });

const pathDefs: Record<string, Record<string, object>> = {
  '/health': { get: { tags: ['System'], summary: 'Health check', responses: responses('200', [503]) } },
  '/auth/signup': { post: { tags: ['Auth'], summary: 'Create a customer account', requestBody: body(signupSchema), responses: responses('201', [400, 409, 429]) } },
  '/auth/login': { post: { tags: ['Auth'], summary: 'Log in (sets httpOnly cookie)', requestBody: body(loginSchema), responses: responses('200', [400, 401, 429]) } },
  '/auth/logout': { post: { tags: ['Auth'], summary: 'Log out', responses: { '204': ok('Logged out') } } },
  '/auth/me': { get: { tags: ['Auth'], summary: 'Current user', responses: responses('200', [401]) } },
  '/products': {
    get: {
      tags: ['Products'],
      summary: 'List products',
      parameters: [
        q('page', { type: 'integer', minimum: 1 }),
        q('limit', { type: 'integer', minimum: 1, maximum: 100 }),
        q('category', { type: 'string' }, 'Category slug'),
        q('q', { type: 'string' }, 'Case-insensitive search'),
        q('sort', { type: 'string', enum: ['newest', 'price_asc', 'price_desc', 'name'] }),
        q('includeInactive', { type: 'string', enum: ['true', 'false'] }, 'Staff only'),
      ],
      responses: responses('200', [400]),
    },
    post: { tags: ['Products'], summary: 'Create product (staff, admin)', requestBody: body(createProductSchema), responses: responses('201', [400, 401, 403]) },
  },
  '/products/{id}': {
    get: { tags: ['Products'], summary: 'Get product by id or slug', parameters: [idParam], responses: responses('200', [404]) },
    patch: { tags: ['Products'], summary: 'Update product (staff; price changes admin only)', parameters: [idParam], requestBody: body(updateProductSchema), responses: responses('200', [400, 401, 403, 404]) },
    delete: { tags: ['Products'], summary: 'Soft-delete product (admin)', parameters: [idParam], responses: { '204': ok('Deleted'), '401': errorResponse, '403': errorResponse, '404': errorResponse } },
  },
  '/products/{id}/image': {
    post: {
      tags: ['Products'],
      summary: 'Upload product image (staff, admin; 2 MB, images only)',
      parameters: [idParam],
      requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { image: { type: 'string', format: 'binary' } } } } } },
      responses: responses('200', [400, 401, 403, 404]),
    },
  },
  '/categories': { get: { tags: ['Products'], summary: 'List categories (cached 5 minutes)', responses: responses('200', []) } },
  '/orders': {
    get: { tags: ['Orders'], summary: 'List orders (customers see their own)', parameters: [q('status', { type: 'string' }), q('page', { type: 'integer' }), q('limit', { type: 'integer' }), q('q', { type: 'string' })], responses: responses('200', [400, 401]) },
    post: { tags: ['Orders'], summary: 'Place order (customer). Prices and totals are computed on the server.', requestBody: body(placeOrderSchema), responses: responses('201', [400, 401, 403, 409]) },
  },
  '/orders/{id}': { get: { tags: ['Orders'], summary: 'Get order', parameters: [idParam], responses: responses('200', [401, 404]) } },
  '/orders/{id}/status': { patch: { tags: ['Orders'], summary: 'Update status (staff, admin). CANCELLED restores stock.', parameters: [idParam], requestBody: body(updateOrderStatusSchema), responses: responses('200', [400, 401, 403, 404, 409]) } },
  '/orders/{id}/cancel': { post: { tags: ['Orders'], summary: 'Cancel own pending order (customer)', parameters: [idParam], responses: responses('200', [401, 404, 409]) } },
  '/orders/{id}/pay': { post: { tags: ['Payments'], summary: 'Initialise payment; returns authorizationUrl', parameters: [idParam], responses: responses('200', [401, 404, 409, 502]) } },
  '/payments/verify': { post: { tags: ['Payments'], summary: 'Verify a payment with Paystack', requestBody: body(paymentReferenceSchema), responses: responses('200', [400, 401, 404]) } },
  '/payments/mock/complete': { post: { tags: ['Payments'], summary: 'Complete a dev-mode payment (mock mode only)', requestBody: body(mockPaymentSchema), responses: responses('200', [400, 401, 404]) } },
  '/webhooks/paystack': { post: { tags: ['Payments'], summary: 'Paystack webhook (HMAC-SHA512 signed)', responses: responses('200', [401]) } },
  '/reports/summary': { get: { tags: ['Reports'], summary: 'Dashboard summary (staff, admin)', responses: responses('200', [401, 403]) } },
  '/reports/sales': { get: { tags: ['Reports'], summary: 'Revenue per day', parameters: [q('from', { type: 'string', format: 'date' }), q('to', { type: 'string', format: 'date' })], responses: responses('200', [400, 401, 403]) } },
  '/users': { get: { tags: ['Users'], summary: 'List users (staff see customers; admin sees all)', parameters: [q('role', { type: 'string' }), q('q', { type: 'string' }), q('page', { type: 'integer' })], responses: responses('200', [401, 403]) } },
  '/users/staff': { post: { tags: ['Users'], summary: 'Create staff/admin account (admin)', requestBody: body(createStaffSchema), responses: responses('201', [400, 401, 403, 409]) } },
  '/users/{id}': { patch: { tags: ['Users'], summary: 'Change role or deactivate (admin)', parameters: [idParam], requestBody: body(updateUserSchema), responses: responses('200', [400, 401, 403, 404]) } },
};

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'OrderHub API',
    version: '1.0.0',
    description: 'Products, orders, payments and dashboard API for OrderHub. Money is integer kobo. Auth uses an httpOnly cookie set by /auth/login.',
  },
  servers: [{ url: env.API_URL }],
  components: {
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: { code: { type: 'string' }, message: { type: 'string' }, details: {}, requestId: { type: 'string' } },
          },
        },
      },
    },
    securitySchemes: { cookieAuth: { type: 'apiKey', in: 'cookie', name: 'orderhub_token' } },
  },
  security: [{ cookieAuth: [] }],
  paths: pathDefs,
};
