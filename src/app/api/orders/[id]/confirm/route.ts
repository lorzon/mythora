import { prisma } from "@/lib/db";
import { ApiError, handler, ok, requireUser } from "@/lib/api";

/** Comprador confirma que recebeu o produto/serviço. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req);
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.buyerId !== me.id) throw new ApiError(404, "Pedido não encontrado");
  if (!["PAID", "DELIVERED"].includes(order.status)) throw new ApiError(409, "O pedido ainda não pode ser concluído");
  await prisma.order.update({ where: { id }, data: { status: "COMPLETED", completedAt: new Date() } });
  return ok({ ok: true });
});
