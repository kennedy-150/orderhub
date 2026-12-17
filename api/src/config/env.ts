import { z } from 'zod';

/** Treat empty strings from .env files as "not set". */
const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined));

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_COST: z.coerce.number().int().min(4).max(15).default(12),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  API_URL: z.string().url().default('http://localhost:3000'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  // Payments: "auto" uses Paystack when PAYSTACK_SECRET_KEY is set, otherwise the built-in mock checkout.
  PAYMENT_MODE: z.enum(['auto', 'paystack', 'mock']).default('auto'),
  PAYSTACK_SECRET_KEY: optionalString,

  // Uploads: Cloudinary when all three are set, otherwise local disk.
  CLOUDINARY_CLOUD_NAME: optionalString,
  CLOUDINARY_API_KEY: optionalString,
  CLOUDINARY_API_SECRET: optionalString,
  UPLOAD_DIR: z.string().default('uploads'),

  // Email: Resend when RESEND_API_KEY is set, otherwise logged to the console.
  RESEND_API_KEY: optionalString,
  EMAIL_FROM: z.string().default('OrderHub <onboarding@resend.dev>'),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}\nSee api/.env.example`);
  }
  return parsed.data;
}

export const env = loadEnv();

export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';

export function paymentMode(): 'paystack' | 'mock' {
  if (env.PAYMENT_MODE === 'paystack') return 'paystack';
  if (env.PAYMENT_MODE === 'mock') return 'mock';
  return env.PAYSTACK_SECRET_KEY ? 'paystack' : 'mock';
}

export function cloudinaryEnabled(): boolean {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}
