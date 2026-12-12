import { prisma } from "./db";

export async function getProductPage(slug: string, viewer?: { id: string; role: string } | null) {
  const p = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      seller: { select: { id: true, name: true, bio: true, verifiedSeller: true, createdAt: true } },
      reviews: { where: { visible: true }, orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { name: true } } } },
    },
  });
  if (!p) return null;
  const canPreview = viewer && (viewer.id === p.sellerId || ["ADMIN", "OWNER"].includes(viewer.role));
  if (p.status !== "APPROVED" && !canPreview) return null;
  const agg = await prisma.review.aggregate({ where: { productId: p.id, visible: true }, _avg: { rating: true }, _count: true });
  const sold = await prisma.orderItem.aggregate({ where: { productId: p.id, order: { status: { in: ["PAID", "DELIVERED", "COMPLETED"] } } }, _sum: { quantity: true } });
  return {
    product: {
      id: p.id,
      slug: p.slug,
      title: p.title,
      shortDescription: p.shortDescription,
      description: p.description,
      priceCents: p.priceCents,
      compareAtCents: p.compareAtCents,
      stock: p.stock,
      status: p.status,
      featured: p.featured,
      gender: p.gender,
      features: p.features as { label: string; value: string }[],
      accountContents: p.accountContents,
      videoUrls: p.videoUrls as string[],
      faq: p.faq as { q: string; a: string }[],
      images: p.images as string[],
      roblox: p.robloxUserId
        ? { userId: p.robloxUserId, username: p.robloxUsername, displayName: p.robloxDisplayName, avatarUrl: p.robloxAvatarUrl, headshotUrl: p.robloxHeadshotUrl }
        : null,
      publishedAt: p.publishedAt,
      category: { name: p.category.name, slug: p.category.slug },
      seller: p.seller,
    },
    reviews: p.reviews.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, createdAt: r.createdAt, author: r.user.name.split(" ")[0] })),
    rating: { avg: agg._avg.rating ?? 0, count: agg._count },
    sold: sold._sum.quantity ?? 0,
  };
}
