import { ApiError, handler, ok, requireUser } from "@/lib/api";
import { orderForViewer } from "@/lib/orders";
import { createPixForOrder } from "@/lib/payments";
import { prisma } from "@/lib/db";

/** Gera (ou reaproveita) o Pix de um pedido pendente. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req);
  const { id } = await params;
  const order = await orderForViewer(id, me);
  if (order.buyerId !== me.id) throw new ApiError(403, "Só o comprador pode gerar o Pix");
  if (order.status === "EXPIRED") await prisma.order.update({ where: { id }, data: { status: "PENDING_PAYMENT" } });
  else if (order.status !== "PENDING_PAYMENT") throw new ApiError(409, "Este pedido não está aguardando pagamento");
  const pay = await createPixForOrder(order, me.email);
  return ok({ payment: { id: pay.id, qrCode: pay.qrCode, qrCodeBase64: pay.qrCodeBase64, expiresAt: pay.expiresAt, status: pay.status } });
});
