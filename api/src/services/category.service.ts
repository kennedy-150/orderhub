import { prisma } from '../lib/prisma';

const TTL_MS = 5 * 60 * 1000;
let cache: { at: number; value: Awaited<ReturnType<typeof loadCategories>> } | null = null;

async function loadCategories() {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
  return categories.map(({ _count, ...c }) => ({ id: c.id, name: c.name, slug: c.slug, productCount: _count.products }));
}

/** Categories rarely change, so they're cached in memory for 5 minutes. */
export async function listCategories() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
  const value = await loadCategories();
  cache = { at: Date.now(), value };
  return value;
}

export function invalidateCategoryCache() {
  cache = null;
}
