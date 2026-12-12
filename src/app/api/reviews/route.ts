import { prisma } from "@/lib/db";
import { ApiError, handler, ok, parseJson, requireUser } from "@/lib/api";
import { reviewSchema } from "@/lib/validation";

export const POST = handler(async (req: Request) => {
  const me = await requireUser(req);
  const data = await parseJson(req, reviewSchema);
  const order = await prisma.order.findUnique({ where: { id: data.orderId }, include: { items: true, review: true } });
  if (!order || order.buyerId !== me.id) throw new ApiError(404, "Pedido não encontrado");
  if (order.status !== "COMPLETED") throw new ApiError(409, "Só é possível avaliar compras concluídas");
  if (order.review) throw new ApiError(409, "Você já avaliou este pedido");
  const review = await prisma.review.create({ data: { rating: data.rating, comment: data.comment, userId: me.id, orderId: order.id, productId: order.items[0].productId } });
  return ok({ review }, 201);
});
