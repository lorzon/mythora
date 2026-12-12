import { prisma } from "@/lib/db";
import { ApiError, handler, ok, parseJson, requireUser } from "@/lib/api";
import { productSchema } from "@/lib/validation";
import { hasRole } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { assertImagesOwned } from "@/lib/schemas-admin";
import { assertCanSubmit, isAccountCategory, resolveAccess } from "@/lib/listing-rules";

async function own(id: string, me: { id: string; role: Parameters<typeof hasRole>[0] }) {
  const p = await prisma.product.findUnique({ where: { id } });
  // Vendedor só enxerga os próprios produtos (admins enxergam todos).
  if (!p || (p.sellerId !== me.id && !hasRole(me.role, "ADMIN"))) throw new ApiError(404, "Produto não encontrado");
  return p;
}

export const GET = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req, "SELLER");
  return ok({ product: await own((await params).id, me) });
});

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req, "SELLER");
  const { id } = await params;
  const existing = await own(id, me);
  const d = await parseJson(req, productSchema);
  await assertImagesOwned(d.images, existing.sellerId, hasRole(me.role, "ADMIN"));
  const enc = await prisma.product.findUniqueOrThrow({ where: { id }, select: { accountAccessEnc: true } });
  const accountAccessEnc = await resolveAccess(d, enc.accountAccessEnc);
  if (d.submit) await assertCanSubmit(existing.sellerId, d.categoryId, d, Boolean(accountAccessEnc));
  // Qualquer edição em produto publicado volta para análise (impede trocar conteúdo após aprovação).
  const status = d.submit || existing.status === "APPROVED" || existing.status === "PENDING" ? "PENDING" : existing.status === "REJECTED" ? "REJECTED" : "DRAFT";
  const p = await prisma.product.update({
    where: { id },
    data: {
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
      status,
      rejectionReason: status === "PENDING" ? null : existing.rejectionReason,
      robloxUserId: d.roblox?.userId ?? null,
      robloxUsername: d.roblox?.username ?? null,
      robloxDisplayName: d.roblox?.displayName ?? null,
      robloxAvatarUrl: d.roblox?.avatarUrl ?? null,
      robloxHeadshotUrl: d.roblox?.headshotUrl ?? null,
    },
  });
  await audit(me.id, "product.update", id, { status });
  return ok({ product: p });
});

export const DELETE = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req, "SELLER");
  const { id } = await params;
  await own(id, me);
  const hasOrders = await prisma.orderItem.count({ where: { productId: id } });
  if (hasOrders) await prisma.product.update({ where: { id }, data: { status: "ARCHIVED" } });
  else await prisma.product.delete({ where: { id } });
  await audit(me.id, hasOrders ? "product.archive" : "product.delete", id);
  return ok({ ok: true, archived: Boolean(hasOrders) });
});
