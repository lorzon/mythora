import { prisma } from "@/lib/db";
import { ApiError, handler, ok, requireUser } from "@/lib/api";
import { applyPaymentStatus } from "@/lib/payments";
import { env } from "@/lib/env";

/** SOMENTE DESENVOLVIMENTO: simula a aprovação do Pix quando o Mercado Pago ainda não foi configurado. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  if (!env.paymentSimulator) throw new ApiError(404, "Não encontrado");
  const me = await requireUser(req);
  const { id } = await params;
  const pay = await prisma.payment.findFirst({ where: { orderId: id, provider: "simulador", status: "PENDING", order: { buyerId: me.id } } });
  if (!pay) throw new ApiError(404, "Pagamento simulado não encontrado");
  await applyPaymentStatus(pay.id, "APPROVED", "approved");
  return ok({ ok: true });
});
