import type { Prisma } from '@prisma/client';

/** Fields that are safe to return for a user. passwordHash is never selected. */
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export const orderInclude = {
  items: true,
  payments: {
    select: { id: true, reference: true, amountKobo: true, status: true, paidAt: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.OrderInclude;
