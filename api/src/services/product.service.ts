import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { slugify, type CreateProductInput, type ProductQuery, type Role, type UpdateProductInput } from '@orderhub/shared';
import { AppError } from '../lib/AppError';
import { pageMeta, paginate } from '../lib/pagination';
import { prisma } from '../lib/prisma';
import { invalidateCategoryCache } from './category.service';

const include = { category: { select: { id: true, name: true, slug: true } } } satisfies Prisma.ProductInclude;

const ORDER_BY: Record<ProductQuery['sort'], Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'asc' }],
  price_asc: [{ priceKobo: 'asc' }, { id: 'asc' }],
  price_desc: [{ priceKobo: 'desc' }, { id: 'asc' }],
  name: [{ name: 'asc' }, { id: 'asc' }],
};

export async function listProducts(query: ProductQuery, canSeeInactive: boolean) {
  const where: Prisma.ProductWhereInput = {
    ...(query.includeInactive && canSeeInactive ? {} : { isActive: true }),
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: 'insensitive' } },
            { description: { contains: query.q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  const [total, data] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, include, orderBy: ORDER_BY[query.sort], ...paginate(query.page, query.limit) }),
  ]);
  return { data, meta: pageMeta(query.page, query.limit, total) };
}

/** Finds by id or slug. Inactive products are hidden from customers. */
export async function getProduct(idOrSlug: string, canSeeInactive: boolean) {
  const product = await prisma.product.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    include,
  });
  if (!product || (!product.isActive && !canSeeInactive)) throw AppError.notFound('Product');
  return product;
}

async function uniqueSlug(name: string) {
  const base = slugify(name) || 'product';
  const taken = await prisma.product.findUnique({ where: { slug: base }, select: { id: true } });
  return taken ? `${base}-${crypto.randomBytes(3).toString('hex')}` : base;
}

async function assertCategory(categoryId: string) {
  const exists = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!exists) throw AppError.badRequest('Category does not exist', [{ path: 'categoryId', message: 'Category does not exist' }], 'VALIDATION_ERROR');
}

export async function createProduct(input: CreateProductInput) {
  await assertCategory(input.categoryId);
  const product = await prisma.product.create({
    data: { ...input, imageUrl: input.imageUrl ?? null, slug: await uniqueSlug(input.name) },
    include,
  });
  invalidateCategoryCache();
  return product;
}

export async function updateProduct(id: string, input: UpdateProductInput, actorRole: Role) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw AppError.notFound('Product');
  // Permissions matrix: staff may edit products, but only admins change prices.
  if (input.priceKobo !== undefined && input.priceKobo !== existing.priceKobo && actorRole !== 'ADMIN') {
    throw AppError.forbidden('Only admins can change prices');
  }
  if (input.categoryId) await assertCategory(input.categoryId);
  const product = await prisma.product.update({ where: { id }, data: input, include });
  invalidateCategoryCache();
  return product;
}

/** Soft delete: old orders keep pointing at the product. */
export async function deleteProduct(id: string) {
  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw AppError.notFound('Product');
  await prisma.product.update({ where: { id }, data: { isActive: false } });
  invalidateCategoryCache();
}

export async function setProductImage(id: string, imageUrl: string) {
  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw AppError.notFound('Product');
  return prisma.product.update({ where: { id }, data: { imageUrl }, include });
}
