import crypto from 'node:crypto';
import { env } from '../config/env';
import { AppError } from './AppError';

const PAYSTACK_BASE = 'https://api.paystack.co';

interface PaystackEnvelope<T> {
  status: boolean;
  message: string;
  data: T;
}

async function paystackRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!env.PAYSTACK_SECRET_KEY) {
    throw new AppError(503, 'PAYMENTS_NOT_CONFIGURED', 'Paystack is not configured on the server');
  }
  let res: Response;
  try {
    res = await fetch(`${PAYSTACK_BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
        ...init.headers,
      },
    });
  } catch {
    throw new AppError(502, 'PAYMENT_PROVIDER_UNREACHABLE', 'Could not reach Paystack, please try again');
  }
  const body = (await res.json().catch(() => null)) as PaystackEnvelope<T> | null;
  if (!res.ok || !body?.status) {
    throw new AppError(502, 'PAYMENT_PROVIDER_ERROR', body?.message ?? 'Paystack request failed');
  }
  return body.data;
}

export interface InitializeArgs {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}

export async function initializeTransaction(args: InitializeArgs) {
  return paystackRequest<{ authorization_url: string; access_code: string; reference: string }>(
    '/transaction/initialize',
    {
      method: 'POST',
      body: JSON.stringify({
        email: args.email,
        amount: args.amountKobo,
        currency: 'NGN',
        reference: args.reference,
        callback_url: args.callbackUrl,
        metadata: args.metadata,
      }),
    },
  );
}

export interface PaystackTransaction {
  status: string;
  reference: string;
  amount: number;
  currency: string;
}

export async function verifyTransaction(reference: string) {
  return paystackRequest<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Paystack signs the raw request body with HMAC-SHA512 using your secret key. */
export function isValidWebhookSignature(rawBody: Buffer, signature: string | undefined): boolean {
  if (!env.PAYSTACK_SECRET_KEY || !signature) return false;
  const expected = crypto.createHmac('sha512', env.PAYSTACK_SECRET_KEY).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
