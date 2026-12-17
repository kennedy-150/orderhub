import { normalizeNigerianPhone, type LoginInput, type SignupInput } from '@orderhub/shared';
import { AppError } from '../lib/AppError';
import { hashPassword, verifyPassword } from '../lib/auth';
import { prisma } from '../lib/prisma';
import { publicUserSelect } from './serializers';

export async function signup(input: SignupInput) {
  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw AppError.conflict('An account with this email already exists', undefined, 'EMAIL_TAKEN');

  return prisma.user.create({
    data: {
      name: input.name,
      email,
      phone: input.phone ? normalizeNigerianPhone(input.phone) : null,
      passwordHash: await hashPassword(input.password),
      role: 'CUSTOMER',
    },
    select: publicUserSelect,
  });
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  // Same message for unknown email and wrong password, so accounts can't be enumerated.
  const ok = user ? await verifyPassword(input.password, user.passwordHash) : false;
  if (!user || !ok || !user.isActive) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  return prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: publicUserSelect });
}

export async function getUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: publicUserSelect });
  if (!user) throw AppError.unauthorized();
  return user;
}
