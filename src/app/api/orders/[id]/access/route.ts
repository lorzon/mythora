import { prisma } from "@/lib/db";
import { ApiError, handler, ok, requireUser } from "@/lib/api";
import { decryptAccess } from "@/lib/account-access";
import { audit } from "@/lib/audit";

const RELEASED = ["PAID", "DELIVERED", "COMPLETED"];

/** Login e senha da conta comprada. Só o comprador, e só depois do pagamento confirmado. */
export const GET = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req);
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    select: { buyerId: true, status: true, items: { select: { title: true, accessEnc: true } } },
  });
  if (!order || order.buyerId !== me.id) throw new ApiError(404, "Pedido não encontrado");
  if (!RELEASED.includes(order.status)) throw new ApiError(403, "Os dados da conta aparecem assim que o pagamento for confirmado.");
  const accounts = await Promise.all(order.items.filter((i) => i.accessEnc).map(async (i) => ({ title: i.title, ...(await decryptAccess(i.accessEnc!)) })));
  if (!accounts.length) throw new ApiError(404, "Este pedido não tem dados de conta");
  await audit(me.id, "order.access_viewed", id);
  return ok({ accounts });
});
