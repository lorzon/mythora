import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

export const cardSelect = {
  id: true,
  slug: true,
  title: true,
  shortDescription: true,
  priceCents: true,
  compareAtCents: true,
  images: true,
  featured: true,
  createdAt: true,
  category: { select: { name: true, slug: true } },
  seller: { select: { id: true, name: true, verifiedSeller: true } },
} satisfies Prisma.ProductSelect;

export async function withRatings<T extends { id: string }>(items: T[]) {
  if (!items.length) return items.map((i) => ({ ...i, rating: { avg: 0, count: 0 } }));
  const agg = await prisma.review.groupBy({
    by: ["productId"],
    where: { productId: { in: items.map((i) => i.id) }, visible: true },
    _avg: { rating: true },
    _count: true,
  });
  const map = new Map(agg.map((a) => [a.productId, { avg: a._avg.rating ?? 0, count: a._count }]));
  return items.map((i) => ({ ...i, rating: map.get(i.id) ?? { avg: 0, count: 0 } }));
}

export type CatalogQuery = { q?: string; categoria?: string; sort?: string; page?: number; vendedor?: string; perPage?: number };

export async function searchProducts(query: CatalogQuery) {
  const perPage = Math.min(query.perPage ?? 12, 48);
  const page = Math.max(1, query.page ?? 1);
  const where: Prisma.ProductWhereInput = {
    status: "APPROVED",
    seller: { active: true },
    ...(query.categoria ? { category: { slug: query.categoria } } : {}),
    ...(query.vendedor ? { sellerId: query.vendedor } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { shortDescription: { contains: query.q, mode: "insensitive" } },
            { description: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "menor-preco" ? [{ priceCents: "asc" }] : query.sort === "maior-preco" ? [{ priceCents: "desc" }] : query.sort === "destaques" ? [{ featured: "desc" }, { publishedAt: "desc" }] : [{ publishedAt: "desc" }];
  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, orderBy, skip: (page - 1) * perPage, take: perPage, select: cardSelect }),
  ]);
  return { total, page, pages: Math.max(1, Math.ceil(total / perPage)), items: await withRatings(items) };
}
