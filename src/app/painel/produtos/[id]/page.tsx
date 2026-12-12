import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { hasRole } from "@/lib/auth";
import { ProductForm } from "@/components/panel/ProductForm";
import { decryptAccess } from "@/lib/account-access";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requirePageUser(`/painel/produtos/${id}`, "SELLER");
  const p = await prisma.product.findUnique({ where: { id }, omit: { accountAccessEnc: false } });
  if (!p || (p.sellerId !== me.id && !hasRole(me.role, "ADMIN"))) notFound();
  // Só o login volta para o formulário; a senha nunca é enviada ao navegador.
  const access = p.accountAccessEnc && p.sellerId === me.id ? await decryptAccess(p.accountAccessEnc) : null;
  const categories = await prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true } });
  return (
    <ProductForm
      categories={categories}
      initial={{
        id: p.id,
        status: p.status,
        rejectionReason: p.rejectionReason,
        title: p.title,
        shortDescription: p.shortDescription,
        description: p.description,
        categoryId: p.categoryId,
        priceCents: p.priceCents,
        compareAtCents: p.compareAtCents,
        stock: p.stock,
        gender: p.gender,
        features: p.features as { label: string; value: string }[],
        faq: p.faq as { q: string; a: string }[],
        images: p.images as string[],
        accountContents: p.accountContents ?? "",
        videoUrls: p.videoUrls as string[],
        accountLogin: access?.login ?? "",
        hasAccountPassword: Boolean(access?.password),
        roblox: p.robloxUserId ? { userId: p.robloxUserId, username: p.robloxUsername ?? "", displayName: p.robloxDisplayName ?? "", avatarUrl: p.robloxAvatarUrl, headshotUrl: p.robloxHeadshotUrl } : null,
      }}
    />
  );
}
