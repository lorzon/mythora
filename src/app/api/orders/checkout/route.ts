import { handler, ok, requireUser } from "@/lib/api";
import { checkoutCart } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

export const POST = handler(async (req: Request) => {
  const me = await requireUser(req);
  rateLimit(`checkout:${me.id}`, 10, 10 * 60 * 1000);
  const orders = await checkoutCart(me);
  return ok({ orders: orders.map((o) => ({ id: o.id, code: o.code, totalCents: o.totalCents })) }, 201);
});
