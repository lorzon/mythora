import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { SellerOrders } from "./SellerOrders";

export default async function SellerOrdersPage() {
  const me = await requirePageUser("/painel/pedidos", "SELLER");
  const orders = await prisma.order.findMany({ where: { sellerId: me.id }, orderBy: { createdAt: "desc" }, take: 200, include: { items: true, buyer: { select: { name: true } } } });
  return <SellerOrders orders={JSON.parse(JSON.stringify(orders))} />;
}
