import express, { Router } from 'express';
import {
  createProductSchema,
  createStaffSchema,
  idParamSchema,
  loginSchema,
  mockPaymentSchema,
  orderQuerySchema,
  paymentReferenceSchema,
  placeOrderSchema,
  productQuerySchema,
  salesQuerySchema,
  signupSchema,
  updateOrderStatusSchema,
  updateProductSchema,
  updateUserSchema,
  userQuerySchema,
} from '@orderhub/shared';
import * as admin from '../controllers/admin.controller';
import * as auth from '../controllers/auth.controller';
import * as orders from '../controllers/order.controller';
import * as products from '../controllers/product.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { authRateLimit, imageUpload } from '../middleware/security';
import { validate } from '../middleware/validate';

const id = validate(idParamSchema, 'params');
const staff = requireRole('STAFF', 'ADMIN');
const adminOnly = requireRole('ADMIN');
const customer = requireRole('CUSTOMER');

/* Auth ---------------------------------------------------------------- */
export const authRouter = Router();
// Rate limit the credential endpoints (not /me, which the app calls on every page load).
authRouter.post('/signup', authRateLimit, validate(signupSchema), auth.signup);
authRouter.post('/login', authRateLimit, validate(loginSchema), auth.login);
authRouter.post('/logout', auth.logout);
authRouter.get('/me', requireAuth, auth.me);

/* Catalogue ----------------------------------------------------------- */
export const productRouter = Router();
productRouter.get('/', validate(productQuerySchema, 'query'), products.list);
productRouter.get('/:id', id, products.get);
productRouter.post('/', staff, validate(createProductSchema), products.create);
productRouter.patch('/:id', staff, id, validate(updateProductSchema), products.update);
productRouter.delete('/:id', adminOnly, id, products.remove);
productRouter.post('/:id/image', staff, id, imageUpload.single('image'), products.uploadImage);

export const categoryRouter = Router();
categoryRouter.get('/', products.categories);

/* Orders and payments ------------------------------------------------- */
export const orderRouter = Router();
orderRouter.post('/', customer, validate(placeOrderSchema), orders.place);
orderRouter.get('/', requireAuth, validate(orderQuerySchema, 'query'), orders.list);
orderRouter.get('/:id', requireAuth, id, orders.get);
orderRouter.patch('/:id/status', staff, id, validate(updateOrderStatusSchema), orders.updateStatus);
orderRouter.post('/:id/cancel', customer, id, orders.cancel);
orderRouter.post('/:id/pay', customer, id, orders.pay);

export const paymentRouter = Router();
paymentRouter.post('/verify', requireAuth, validate(paymentReferenceSchema), orders.verifyPayment);
paymentRouter.post('/mock/complete', customer, validate(mockPaymentSchema), orders.completeMockPayment);

/** Mounted before express.json(): the signature is computed over the raw bytes. */
export const webhookRouter = Router();
webhookRouter.post('/paystack', express.raw({ type: '*/*', limit: '1mb' }), orders.paystackWebhook);

/* Dashboard ----------------------------------------------------------- */
export const reportRouter = Router();
reportRouter.use(staff);
reportRouter.get('/summary', admin.summary);
reportRouter.get('/sales', validate(salesQuerySchema, 'query'), admin.sales);

export const userRouter = Router();
userRouter.get('/', staff, validate(userQuerySchema, 'query'), admin.listUsers);
userRouter.post('/staff', adminOnly, validate(createStaffSchema), admin.createStaff);
userRouter.patch('/:id', adminOnly, id, validate(updateUserSchema), admin.updateUser);
