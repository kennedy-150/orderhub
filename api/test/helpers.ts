import crypto from 'node:crypto';
import request from 'supertest';
import type { Role } from '@orderhub/shared';
import { createApp } from '../src/app';
import { hashPassword } from '../src/lib/auth';
import { prisma } from '../src/lib/prisma';
import { invalidateCategoryCache } from '../src/services/category.service';

export const app = createApp();
export const PASSWORD = 'Password123';

export async function resetDb() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Payment", "OrderItem", "Order", "Product", "Category", "User" RESTART IDENTITY CASCADE',
  );
  invalidateCategoryCache();
}

let counter = 0;
const unique = () => `${Date.now().toString(36)}${(counter++).toString(36)}`;

export async function createUser(role: Role = 'CUSTOMER', overrides: { email?: string; isActive?: boolean } = {}) {
  return prisma.user.create({
    data: {
      name: `${role.toLowerCase()} ${unique()}`,
      email: overrides.email ?? `${role.toLowerCase()}-${unique()}@test.ng`,
      passwordHash: await hashPassword(PASSWORD),
      role,
      isActive: overrides.isActive ?? true,
    },
  });
}

/** A supertest agent that is logged in (it keeps the auth cookie). */
export async function loginAs(role: Role = 'CUSTOMER') {
  const user = await createUser(role);
  const agent = request.agent(app);
  const res = await agent.post('/auth/login').send({ email: user.email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, user };
}

export async function createCategory(name = `Category ${unique()}`) {
  return prisma.category.create({ data: { name, slug: name.toLowerCase().replace(/\s+/g, '-') } });
}

export async function createProduct(overrides: Partial<{ name: string; priceKobo: number; stock: number; categoryId: string; isActive: boolean; description: string }> = {}) {
  const categoryId = overrides.categoryId ?? (await createCategory()).id;
  const name = overrides.name ?? `Product ${unique()}`;
  return prisma.product.create({
    data: {
      name,
      slug: `${name.toLowerCase().replace(/\s+/g, '-')}-${unique()}`,
      description: overrides.description ?? 'A test product description.',
      priceKobo: overrides.priceKobo ?? 100_000,
      stock: overrides.stock ?? 10,
      isActive: overrides.isActive ?? true,
      categoryId,
    },
  });
}

export const checkoutDetails = {
  customerName: 'Ada Obi',
  phone: '08031234567',
  email: 'ada@test.ng',
  deliveryMethod: 'DELIVERY' as const,
  deliveryZone: 'LAGOS_MAINLAND' as const,
  address: '12 Allen Avenue, Ikeja',
};

export function signPaystack(body: string, secret = process.env.PAYSTACK_SECRET_KEY ?? '') {
  return crypto.createHmac('sha512', secret).update(body).digest('hex');
}
