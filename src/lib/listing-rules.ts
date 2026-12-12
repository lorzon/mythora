import { prisma } from "./db";
import { ApiError } from "./api";
import { decryptAccess, encryptAccess, type AccountAccess } from "./account-access";

/** Slug da categoria de contas Roblox (criada pelo seed). */
export const ACCOUNT_CATEGORY = "contas-roblox";

/** Regras para enviar um anúncio para aprovação. */
export async function assertCanSubmit(sellerId: string, categoryId: string, d: { images: string[]; accountContents?: string; roblox?: unknown }, hasAccess = false) {
  const seller = await prisma.user.findUnique({ where: { id: sellerId }, select: { cpfEncrypted: true } });
  if (!seller?.cpfEncrypted) throw new ApiError(422, "Cadastre seu CPF em Painel → Meus dados antes de enviar anúncios. Ele fica protegido e não aparece no site.");
  if (d.images.length === 0) throw new ApiError(422, "Adicione pelo menos uma imagem antes de enviar para aprovação");
  const cat = await prisma.category.findUnique({ where: { id: categoryId }, select: { slug: true } });
  if (cat?.slug === ACCOUNT_CATEGORY) {
    if (!d.roblox) throw new ApiError(422, "Busque o nome da conta Roblox no anúncio");
    if ((d.accountContents ?? "").length < 20) throw new ApiError(422, "Descreva o que a conta tem no Roblox (mínimo 20 caracteres)");
    if (d.images.length < 2) throw new ApiError(422, "Envie pelo menos 2 imagens de prova da conta");
    if (!hasAccess) throw new ApiError(422, "Informe o login e a senha da conta. Eles só aparecem para o comprador depois do pagamento confirmado.");
  }
}

/** Calcula o login/senha criptografado a partir do formulário, mantendo o que já estava salvo quando os campos vêm vazios. */
export async function resolveAccess(d: { accountLogin?: string; accountPassword?: string }, existingEnc: string | null) {
  const login = (d.accountLogin ?? "").trim();
  const password = d.accountPassword ?? "";
  if (!login && !password) return existingEnc;
  let current: AccountAccess | null = null;
  if (existingEnc) current = await decryptAccess(existingEnc);
  const next = { login: login || current?.login || "", password: password || current?.password || "" };
  if (!next.login || !next.password) throw new ApiError(422, "Preencha o login e a senha da conta");
  return encryptAccess(next);
}

export async function isAccountCategory(categoryId: string) {
  const cat = await prisma.category.findUnique({ where: { id: categoryId }, select: { slug: true } });
  return cat?.slug === ACCOUNT_CATEGORY;
}
