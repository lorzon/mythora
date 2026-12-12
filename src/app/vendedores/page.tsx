import Link from "next/link";
import type { Metadata } from "next";
import { BadgeCheck } from "lucide-react";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Vendedores autorizados" };

export default async function SellersPage() {
  const sellers = await prisma.user.findMany({
    where: { role: { in: ["SELLER", "ADMIN", "OWNER"] }, active: true, products: { some: { status: "APPROVED" } } },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, bio: true, verifiedSeller: true, _count: { select: { products: { where: { status: "APPROVED" } }, sales: { where: { status: "COMPLETED" } } } } },
  });
  return (
    <div className="container-x py-10">
      <h1 className="font-display text-4xl font-black text-white">Vendedores autorizados</h1>
      <p className="mt-2 max-w-2xl text-white/55">Somente vendedores aprovados pela administração podem anunciar. Cada anúncio também passa por análise antes de ir ao ar.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sellers.map((s) => (
          <Link key={s.id} href={`/loja/${s.id}`} className="card card-hover p-6">
            <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-arcane-500 to-royal-600 font-display text-xl font-black">{s.name[0]}</span>
            <p className="mt-4 flex items-center gap-1.5 text-lg font-semibold text-white">{s.name} {s.verifiedSeller && <BadgeCheck className="size-4 text-royal-400" />}</p>
            <p className="mt-1 line-clamp-2 text-sm text-white/55">{s.bio || "Vendedor autorizado Mythora"}</p>
            <p className="mt-3 text-xs text-gold-300/80">{s._count.products} produtos · {s._count.sales} vendas concluídas</p>
          </Link>
        ))}
        {!sellers.length && <p className="card p-10 text-white/50">Nenhum vendedor com produtos publicados ainda.</p>}
      </div>
    </div>
  );
}
