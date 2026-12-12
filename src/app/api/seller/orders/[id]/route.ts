import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, handler, ok, parseJson, requireUser } from "@/lib/api";
import { audit } from "@/lib/audit";

/** Vendedor marca o pedido como entregue, com instruções/link de entrega para o comprador. */
export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req, "SELLER");
  const { id } = await params;
  const { deliveryNote } = await parseJson(req, z.object({ deliveryNote: z.string().trim().min(5, "Escreva as instruções de entrega").max(2000) }));
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.sellerId !== me.id) throw new ApiError(404, "Pedido não encontrado");
  if (!["PAID", "DELIVERED"].includes(order.status)) throw new ApiError(409, "Só é possível entregar pedidos pagos");
  await prisma.order.update({ where: { id }, data: { status: "DELIVERED", deliveryNote } });
  await audit(me.id, "order.deliver", id);
  return ok({ ok: true });
});
