import { notFound } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { searchProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { dateBR } from "@/lib/format";

export default async function StorePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await prisma.user.findFirst({ where: { id, active: true, role: { in: ["SELLER", "ADMIN", "OWNER"] } }, select: { id: true, name: true, bio: true, verifiedSeller: true, createdAt: true, _count: { select: { sales: { where: { status: "COMPLETED" } } } } } });
  if (!s) notFound();
  const { items } = await searchProducts({ vendedor: s.id, perPage: 48 });
  const agg = await prisma.review.aggregate({ where: { product: { sellerId: s.id }, visible: true }, _avg: { rating: true }, _count: true });
  return (
    <div className="container-x py-10">
      <div className="card relative overflow-hidden p-8">
        <div className="absolute inset-0 bg-gradient-to-r from-arcane-600/25 via-transparent to-gold-400/10" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className="grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-arcane-500 to-royal-600 font-display text-3xl font-black">{s.name[0]}</span>
          <div>
            <h1 className="flex items-center gap-2 font-display text-3xl font-black text-white">{s.name} {s.verifiedSeller && <BadgeCheck className="size-6 text-royal-400" />}</h1>
            <p className="mt-1 max-w-2xl text-white/60">{s.bio || "Vendedor autorizado Mythora."}</p>
            <p className="mt-2 text-sm text-white/45">
              Desde {dateBR(s.createdAt)} · {s._count.sales} vendas concluídas{agg._count ? ` · nota ${(agg._avg.rating ?? 0).toFixed(1)} (${agg._count})` : ""}
            </p>
          </div>
        </div>
      </div>
      <h2 className="section-title mt-10 mb-5">Produtos</h2>
      {items.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p className="card p-10 text-center text-white/50">Nenhum produto publicado.</p>}
    </div>
  );
}
