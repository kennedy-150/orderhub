import type { RequestHandler } from 'express';
import type { MockPaymentInput, OrderQuery, PlaceOrderInput, UpdateOrderStatusInput } from '@orderhub/shared';
import { currentUser } from '../middleware/auth';
import * as orderService from '../services/order.service';
import * as paymentService from '../services/payment.service';

type IdParams = { id: string };

export const place: RequestHandler = async (req, res) => {
  const order = await orderService.placeOrder(currentUser(req).id, req.body as PlaceOrderInput);
  res.status(201).json({ data: order });
};

export const list: RequestHandler = async (req, res) => {
  res.json(await orderService.listOrders(currentUser(req), req.query as unknown as OrderQuery));
};

export const get: RequestHandler<IdParams> = async (req, res) => {
  res.json({ data: await orderService.getOrder(currentUser(req), req.params.id) });
};

export const updateStatus: RequestHandler<IdParams> = async (req, res) => {
  const { status } = req.body as UpdateOrderStatusInput;
  res.json({ data: await orderService.updateOrderStatus(req.params.id, status) });
};

export const cancel: RequestHandler<IdParams> = async (req, res) => {
  res.json({ data: await orderService.cancelOwnOrder(currentUser(req), req.params.id) });
};

export const pay: RequestHandler<IdParams> = async (req, res) => {
  res.json({ data: await paymentService.initializePayment(currentUser(req), req.params.id) });
};

export const verifyPayment: RequestHandler = async (req, res) => {
  const { reference } = req.body as { reference: string };
  res.json({ data: await paymentService.verifyPayment(currentUser(req), reference) });
};

export const completeMockPayment: RequestHandler = async (req, res) => {
  const { reference, outcome } = req.body as MockPaymentInput;
  res.json({ data: await paymentService.completeMockPayment(currentUser(req), reference, outcome) });
};

export const paystackWebhook: RequestHandler = async (req, res) => {
  const signature = req.header('x-paystack-signature');
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
  const result = await paymentService.handleWebhook(rawBody, signature);
  res.status(200).json({ received: true, ...result });
};
