import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/api";

export const GET = handler(async (req: Request) => {
  const me = await requireUser(req);
  const orders = await prisma.order.findMany({
    where: { buyerId: me.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: true, seller: { select: { name: true } }, review: { select: { id: true } } },
  });
  return ok({ orders });
});
