import Link from "next/link";
import type { Metadata } from "next";
import { SlidersHorizontal } from "lucide-react";
import { prisma } from "@/lib/db";
import { searchProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = { title: "Produtos" };

type SP = Promise<{ q?: string; categoria?: string; sort?: string; page?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [categories, result] = await Promise.all([
    prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    searchProducts({ q: sp.q?.slice(0, 80), categoria: sp.categoria, sort: sp.sort, page: Number(sp.page || 1), perPage: 12 }),
  ]);
  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q: sp.q, categoria: sp.categoria, sort: sp.sort, ...patch };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return `/produtos${s ? `?${s}` : ""}`;
  };
  const active = categories.find((c) => c.slug === sp.categoria);

  return (
    <div className="container-x py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-black text-white sm:text-4xl">{active ? active.name : sp.q ? `Resultados para “${sp.q}”` : "Todos os produtos"}</h1>
        <p className="mt-2 text-white/55">{active?.description ?? `${result.total} produto(s) encontrado(s)`}</p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-6">
          <form action="/produtos" className="card p-4">
            <label className="label" htmlFor="q">Buscar</label>
            <input id="q" name="q" defaultValue={sp.q} className="input" placeholder="Ex.: thumbnail, guia..." />
            {sp.categoria && <input type="hidden" name="categoria" value={sp.categoria} />}
            <button className="btn-primary mt-3 w-full">Buscar</button>
          </form>
          <div className="card p-4">
            <p className="label flex items-center gap-1.5"><SlidersHorizontal className="size-3.5" /> Categorias</p>
            <nav className="mt-2 flex flex-col gap-1">
              <Link href={qs({ categoria: undefined, page: undefined })} className={`rounded-lg px-3 py-2 text-sm ${!sp.categoria ? "bg-arcane-500/15 text-white" : "text-white/60 hover:bg-white/5"}`}>Todas</Link>
              {categories.map((c) => (
                <Link key={c.id} href={qs({ categoria: c.slug, page: undefined })} className={`rounded-lg px-3 py-2 text-sm ${sp.categoria === c.slug ? "bg-arcane-500/15 text-white" : "text-white/60 hover:bg-white/5"}`}>
                  {c.name}
                </Link>
              ))}
            </nav>
          </div>
        </aside>
        <div>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="text-sm text-white/45">Ordenar:</span>
            {[
              [undefined, "Mais recentes"],
              ["destaques", "Destaques"],
              ["menor-preco", "Menor preço"],
              ["maior-preco", "Maior preço"],
            ].map(([v, l]) => (
              <Link key={l} href={qs({ sort: v, page: undefined })} className={`rounded-full border px-3 py-1 text-xs font-semibold ${sp.sort === v || (!sp.sort && !v) ? "border-gold-400/50 bg-gold-400/10 text-gold-200" : "border-white/10 text-white/60 hover:border-white/25"}`}>
                {l}
              </Link>
            ))}
          </div>
          {result.items.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{result.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          ) : (
            <div className="card p-12 text-center">
              <p className="text-lg font-semibold text-white">Nenhum produto encontrado</p>
              <p className="mt-1 text-white/50">Tente outra busca ou categoria.</p>
              <Link href="/produtos" className="btn-ghost mt-5">Limpar filtros</Link>
            </div>
          )}
          {result.pages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {Array.from({ length: result.pages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={qs({ page: String(n) })} className={`grid size-9 place-items-center rounded-lg text-sm font-semibold ${n === result.page ? "bg-arcane-500 text-white" : "border border-white/10 text-white/60 hover:bg-white/5"}`}>
                  {n}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
