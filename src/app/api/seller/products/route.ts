import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { ApiError, handler, ok, parseJson, requireUser } from "@/lib/api";
import { productSchema } from "@/lib/validation";
import { slugify } from "@/lib/format";
import { audit } from "@/lib/audit";
import { assertImagesOwned } from "@/lib/schemas-admin";
import { assertCanSubmit, isAccountCategory, resolveAccess } from "@/lib/listing-rules";

export const GET = handler(async (req: Request) => {
  const me = await requireUser(req, "SELLER");
  const products = await prisma.product.findMany({ where: { sellerId: me.id }, orderBy: { updatedAt: "desc" }, include: { category: { select: { name: true } } } });
  return ok({ products });
});


export const POST = handler(async (req: Request) => {
  const me = await requireUser(req, "SELLER");
  const d = await parseJson(req, productSchema);
  const cat = await prisma.category.findFirst({ where: { id: d.categoryId, active: true } });
  if (!cat) throw new ApiError(422, "Categoria inválida");
  await assertImagesOwned(d.images, me.id, false);
  const accountAccessEnc = await resolveAccess(d, null);
  if (d.submit) await assertCanSubmit(me.id, d.categoryId, d, Boolean(accountAccessEnc));
  const p = await prisma.product.create({
    data: {
      slug: `${slugify(d.title)}-${randomBytes(3).toString("hex")}`,
      title: d.title,
      shortDescription: d.shortDescription,
      description: d.description,
      priceCents: d.priceCents,
      compareAtCents: d.compareAtCents ?? null,
      stock: (await isAccountCategory(d.categoryId)) ? Math.min(d.stock, 1) : d.stock, // cada conta é única
      gender: d.gender,
      features: d.features,
      faq: d.faq,
      images: d.images,
      accountContents: d.accountContents || null,
      videoUrls: d.videoUrls,
      accountAccessEnc,
      categoryId: d.categoryId,
      sellerId: me.id,
      status: d.submit ? "PENDING" : "DRAFT",
      robloxUserId: d.roblox?.userId ?? null,
      robloxUsername: d.roblox?.username ?? null,
      robloxDisplayName: d.roblox?.displayName ?? null,
      robloxAvatarUrl: d.roblox?.avatarUrl ?? null,
      robloxHeadshotUrl: d.roblox?.headshotUrl ?? null,
    },
  });
  await audit(me.id, "product.create", p.id, { status: p.status });
  return ok({ product: p }, 201);
});
