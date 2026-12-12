import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/page-auth";
import { prisma } from "@/lib/db";
import { OrderView } from "./OrderView";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/conta/pedidos/${id}`);
  const exists = await prisma.order.findFirst({ where: { id, buyerId: user.id }, select: { id: true } });
  if (!exists) notFound();
  return <OrderView id={id} />;
}
