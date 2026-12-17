import type { Prisma } from '@prisma/client';
import { normalizeNigerianPhone, type CreateStaffInput, type UpdateUserInput, type UserQuery } from '@orderhub/shared';
import { AppError } from '../lib/AppError';
import { hashPassword } from '../lib/auth';
import { pageMeta, paginate } from '../lib/pagination';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';
import { publicUserSelect } from './serializers';

export async function listUsers(actor: AuthUser, query: UserQuery) {
  // Staff can look up customers; only admins see staff accounts.
  const role = actor.role === 'ADMIN' ? query.role : 'CUSTOMER';
  const where: Prisma.UserWhereInput = {
    ...(role ? { role } : {}),
    ...(query.q
      ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } }, { email: { contains: query.q, mode: 'insensitive' } }] }
      : {}),
  };
  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: { ...publicUserSelect, _count: { select: { orders: true } } },
      orderBy: { createdAt: 'desc' },
      ...paginate(query.page, query.limit),
    }),
  ]);
  const data = users.map(({ _count, ...u }) => ({ ...u, orderCount: _count.orders }));
  return { data, meta: pageMeta(query.page, query.limit, total) };
}

export async function createStaff(input: CreateStaffInput) {
  const email = input.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email } })) {
    throw AppError.conflict('An account with this email already exists', undefined, 'EMAIL_TAKEN');
  }
  return prisma.user.create({
    data: {
      name: input.name,
      email,
      phone: input.phone ? normalizeNigerianPhone(input.phone) : null,
      role: input.role,
      passwordHash: await hashPassword(input.password),
    },
    select: publicUserSelect,
  });
}

export async function updateUser(actor: AuthUser, id: string, input: UpdateUserInput) {
  if (id === actor.id) throw AppError.badRequest('You cannot change your own role or status', undefined, 'SELF_UPDATE');
  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw AppError.notFound('User');
  return prisma.user.update({ where: { id }, data: input, select: publicUserSelect });
}
