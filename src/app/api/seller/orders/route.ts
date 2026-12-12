import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/api";

export const GET = handler(async (req: Request) => {
  const me = await requireUser(req, "SELLER");
  const orders = await prisma.order.findMany({
    where: { sellerId: me.id },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { items: true, buyer: { select: { name: true } }, payments: { select: { status: true, provider: true, collector: true }, take: 1, orderBy: { createdAt: "desc" } } },
  });
  return ok({ orders });
});
