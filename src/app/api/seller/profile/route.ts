import { prisma } from "@/lib/db";
import { ApiError, handler, ok, parseJson, requireUser } from "@/lib/api";
import { sellerCpfSchema } from "@/lib/validation";
import { encryptCpf, isValidCpf } from "@/lib/cpf";
import { audit } from "@/lib/audit";

/** Dados do vendedor. O CPF nunca é devolvido: só se ele já foi cadastrado. */
export const GET = handler(async (req: Request) => {
  const me = await requireUser(req, "SELLER");
  const u = await prisma.user.findUniqueOrThrow({ where: { id: me.id }, select: { cpfEncrypted: true, cpfUpdatedAt: true } });
  return ok({ hasCpf: Boolean(u.cpfEncrypted), cpfUpdatedAt: u.cpfUpdatedAt });
});

export const PUT = handler(async (req: Request) => {
  const me = await requireUser(req, "SELLER");
  const { cpf } = await parseJson(req, sellerCpfSchema);
  if (!isValidCpf(cpf)) throw new ApiError(422, "CPF inválido. Confira os números.");
  await prisma.user.update({ where: { id: me.id }, data: { cpfEncrypted: await encryptCpf(cpf), cpfUpdatedAt: new Date() } });
  await audit(me.id, "seller.cpf_set", me.id);
  return ok({ ok: true });
});
