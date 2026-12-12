import { handler, ok, requireUser } from "@/lib/api";
import { orderForViewer, publicOrder } from "@/lib/orders";
import { env } from "@/lib/env";

export const GET = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req);
  const { id } = await params;
  const order = await orderForViewer(id, me, { sync: true });
  const privileged = order.sellerId === me.id || me.role === "ADMIN" || me.role === "OWNER";
  return ok({ order: publicOrder(order, privileged), simulator: env.paymentSimulator });
});
