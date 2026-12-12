import Link from "next/link";
import { DollarSign, Package, Clock, ShoppingCart, PlusCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { brl, dateTimeBR } from "@/lib/format";
import { StatCard } from "@/components/panel/PanelShell";
import { StatusBadge } from "@/components/StatusBadge";

export default async function SellerHome() {
  const me = await requirePageUser("/painel", "SELLER");
  const paid = { in: ["PAID", "DELIVERED", "COMPLETED"] as ("PAID" | "DELIVERED" | "COMPLETED")[] };
  const [rev, toDeliver, published, pending, recent, rejected] = await Promise.all([
    prisma.order.aggregate({ where: { sellerId: me.id, status: paid }, _sum: { totalCents: true, sellerNetCents: true }, _count: true }),
    prisma.order.count({ where: { sellerId: me.id, status: "PAID" } }),
    prisma.product.count({ where: { sellerId: me.id, status: "APPROVED" } }),
    prisma.product.count({ where: { sellerId: me.id, status: "PENDING" } }),
    prisma.order.findMany({ where: { sellerId: me.id }, orderBy: { createdAt: "desc" }, take: 6, include: { items: true, buyer: { select: { name: true } } } }),
    prisma.product.findMany({ where: { sellerId: me.id, status: "REJECTED" }, select: { id: true, title: true, rejectionReason: true } }),
  ]);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Vendas (bruto)" value={brl(rev._sum.totalCents ?? 0)} hint={`Líquido estimado: ${brl(rev._sum.sellerNetCents ?? 0)}`} icon={<DollarSign className="size-4" />} />
        <StatCard label="Pedidos pagos" value={String(rev._count)} icon={<ShoppingCart className="size-4" />} />
        <StatCard label="A entregar" value={String(toDeliver)} hint="Pedidos pagos aguardando entrega" icon={<Clock className="size-4" />} />
        <StatCard label="Produtos" value={`${published} publicados`} hint={`${pending} em análise`} icon={<Package className="size-4" />} />
      </div>
      {rejected.length > 0 && (
        <div className="card border-red-500/30 p-5">
          <p className="font-semibold text-red-200">Produtos recusados</p>
          {rejected.map((r) => (
            <p key={r.id} className="mt-2 text-sm text-white/65"><Link href={`/painel/produtos/${r.id}`} className="text-white hover:underline">{r.title}</Link> — {r.rejectionReason}</p>
          ))}
        </div>
      )}
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-white">Pedidos recentes</h2>
          <Link href="/painel/produtos/novo" className="btn-gold"><PlusCircle className="size-4" /> Novo produto</Link>
        </div>
        <div className="mt-4 divide-y divide-white/5">
          {recent.map((o) => (
            <Link key={o.id} href="/painel/pedidos" className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="font-mono text-xs text-white/40">#{o.code}</span>
              <span className="flex-1 text-white/80">{o.items[0]?.title} — {o.buyer.name}</span>
              <span className="text-white/40">{dateTimeBR(o.createdAt)}</span>
              <StatusBadge status={o.status} />
              <span className="font-semibold text-gold-300">{brl(o.totalCents)}</span>
            </Link>
          ))}
          {!recent.length && <p className="py-6 text-center text-white/45">Nenhum pedido ainda.</p>}
        </div>
      </div>
    </div>
  );
}
