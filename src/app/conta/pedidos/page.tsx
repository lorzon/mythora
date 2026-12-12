import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { brl, dateTimeBR } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata: Metadata = { title: "Meus pedidos" };

export default async function OrdersPage() {
  const user = await requirePageUser("/conta/pedidos");
  const orders = await prisma.order.findMany({ where: { buyerId: user.id }, orderBy: { createdAt: "desc" }, include: { items: true, seller: { select: { name: true } } } });
  return (
    <div>
      <h2 className="section-title text-2xl">Meus pedidos</h2>
      {orders.length === 0 ? (
        <div className="card mt-6 p-10 text-center text-white/50">Você ainda não fez pedidos. <Link href="/produtos" className="text-gold-300 hover:underline">Ver produtos</Link></div>
      ) : (
        <div className="mt-6 space-y-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/conta/pedidos/${o.id}`} className="card card-hover flex flex-wrap items-center gap-4 p-5">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs text-white/40">#{o.code} · {dateTimeBR(o.createdAt)}</p>
                <p className="mt-1 line-clamp-1 font-semibold text-white">{o.items.map((i) => i.title).join(", ")}</p>
                <p className="text-sm text-white/45">Vendedor: {o.seller.name}</p>
              </div>
              <StatusBadge status={o.status} />
              <p className="font-display text-lg font-bold text-gold-300">{brl(o.totalCents)}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
