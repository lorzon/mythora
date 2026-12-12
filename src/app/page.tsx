import Link from "next/link";
import { ArrowRight, BadgeCheck, ShieldCheck, Zap, Sparkles, Wand2, Headphones, Smartphone } from "lucide-react";
import { prisma } from "@/lib/db";
import { cardSelect, withRatings } from "@/lib/catalog";
import { ProductCard, firstImage } from "@/components/ProductCard";
import { CategoryIcon } from "@/components/CategoryIcon";
import { Stars } from "@/components/Stars";
import { Faq, GENERAL_FAQ } from "@/components/Faq";
import { brl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const live = { status: "APPROVED" as const, seller: { active: true } };
  const [categories, featuredRaw, recentRaw, sellers, promos, reviews, stats] = await Promise.all([
    prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: { where: { status: "APPROVED" } } } } } }),
    prisma.product.findMany({ where: { ...live, featured: true }, orderBy: { publishedAt: "desc" }, take: 8, select: cardSelect }),
    prisma.product.findMany({ where: live, orderBy: { publishedAt: "desc" }, take: 8, select: cardSelect }),
    prisma.user.findMany({
      where: { role: { in: ["SELLER", "ADMIN", "OWNER"] }, active: true, products: { some: { status: "APPROVED" } } },
      take: 6,
      select: { id: true, name: true, bio: true, verifiedSeller: true, _count: { select: { products: { where: { status: "APPROVED" } }, sales: { where: { status: "COMPLETED" } } } } },
    }),
    prisma.promotion.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
    prisma.review.findMany({ where: { visible: true, rating: { gte: 4 } }, orderBy: { createdAt: "desc" }, take: 6, include: { user: { select: { name: true } }, product: { select: { title: true, slug: true } } } }),
    prisma.order.count({ where: { status: { in: ["PAID", "DELIVERED", "COMPLETED"] } } }),
  ]);
  const featured = await withRatings(featuredRaw);
  const recent = await withRatings(recentRaw);
  const hero = featured[0] ?? recent[0];
  const heroImg = hero ? firstImage(hero.images) : null;

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="container-x grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <span className="badge border-gold-400/30 bg-gold-400/10 text-gold-300">
              <Sparkles className="size-3" /> Marketplace premium da comunidade
            </span>
            <h1 className="mt-5 font-display text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
              Poderes lendários para <span className="text-gradient-gold shine">sua jornada</span> nos mares.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/65">
              Artes, thumbnails, guias e aulas de vendedores verificados. Pague com Pix, receba com segurança e acompanhe tudo pelo site ou pelo app.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/produtos" className="btn-gold px-6 py-3 text-base">
                Explorar produtos <ArrowRight className="size-4" />
              </Link>
              <Link href="/app" className="btn-ghost px-6 py-3 text-base">
                <Smartphone className="size-4" /> Baixar app
              </Link>
            </div>
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4">
              {[
                [String(recent.length ? (await prisma.product.count({ where: live })) : 0), "produtos ativos"],
                [String(sellers.length), "vendedores verificados"],
                [String(stats), "vendas concluídas"],
              ].map(([n, l]) => (
                <div key={l} className="card p-3 text-center">
                  <p className="font-display text-2xl font-black text-white">{n}</p>
                  <p className="text-[11px] text-white/50">{l}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-8 rounded-[3rem] bg-gradient-to-tr from-arcane-600/30 via-royal-500/20 to-gold-400/20 blur-3xl" />
            {hero ? (
              <Link href={`/produto/${hero.slug}`} className="relative block animate-float">
                <div className="card overflow-hidden p-2 shadow-[0_40px_120px_-30px_rgba(139,92,246,0.6)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {heroImg && <img src={heroImg} alt={hero.title} className="aspect-[3/2] w-full rounded-xl object-cover" />}
                  <div className="flex items-center justify-between p-4">
                    <div>
                      <p className="text-xs text-gold-300">Em destaque</p>
                      <p className="font-semibold text-white">{hero.title}</p>
                    </div>
                    <p className="font-display text-2xl font-black text-gradient-gold">{brl(hero.priceCents)}</p>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="card relative grid aspect-[3/2] place-items-center text-white/50">Os primeiros produtos aparecerão aqui.</div>
            )}
          </div>
        </div>
      </section>

      {/* GARANTIAS */}
      <section className="container-x">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [ShieldCheck, "Vendedores verificados", "Cada vendedor é autorizado manualmente."],
            [Zap, "Pix com confirmação automática", "Pagou, o pedido é liberado na hora."],
            [Wand2, "Artes criadas com IA", "Anúncios com visual profissional."],
            [Headphones, "Suporte de verdade", "Chamados respondidos pela equipe."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof ShieldCheck;
            return (
              <div key={t as string} className="card flex items-start gap-3 p-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-arcane-500/25 to-royal-500/20 text-arcane-300"><I className="size-5" /></span>
                <div>
                  <p className="font-semibold text-white">{t as string}</p>
                  <p className="text-sm text-white/55">{d as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CATEGORIAS */}
      <section className="container-x mt-20">
        <SectionHead title="Categorias" subtitle="Encontre exatamente o que você procura" href="/produtos" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {categories.map((c) => (
            <Link key={c.id} href={`/produtos?categoria=${c.slug}`} className="card card-hover group flex flex-col items-center gap-3 p-5 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-gold-400/20 to-arcane-500/20 text-gold-300 transition group-hover:scale-110">
                <CategoryIcon name={c.icon} className="size-6" />
              </span>
              <span className="text-sm font-semibold text-white">{c.name}</span>
              <span className="text-[11px] text-white/40">{c._count.products} produtos</span>
            </Link>
          ))}
        </div>
      </section>

      {/* DESTAQUES */}
      {featured.length > 0 && (
        <section className="container-x mt-20">
          <SectionHead title="Produtos em destaque" subtitle="Selecionados pela nossa equipe" href="/produtos?sort=destaques" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{featured.slice(0, 4).map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      {/* PROMOÇÕES */}
      {promos.length > 0 && (
        <section id="promocoes" className="container-x mt-20 scroll-mt-24">
          <div className={`grid gap-5 ${promos.length > 1 ? "lg:grid-cols-2" : ""}`}>
            {promos.map((p) => (
              <div
                key={p.id}
                className={`relative overflow-hidden rounded-3xl border p-8 sm:p-10 ${
                  p.theme === "gold" ? "border-gold-400/30 bg-gradient-to-br from-gold-500/25 via-ink-850 to-ink-900" : p.theme === "royal" ? "border-royal-500/30 bg-gradient-to-br from-royal-600/30 via-ink-850 to-ink-900" : "border-arcane-500/30 bg-gradient-to-br from-arcane-600/30 via-ink-850 to-ink-900"
                }`}
              >
                <div className="absolute -top-10 -right-10 size-48 rounded-full bg-white/5 blur-2xl" />
                <span className="badge border-white/15 bg-white/5 text-white/80">Promoção</span>
                <h3 className="mt-4 font-display text-2xl font-black text-white sm:text-3xl">{p.title}</h3>
                <p className="mt-2 max-w-md text-white/65">{p.subtitle}</p>
                <Link href={p.ctaHref} className={`${p.theme === "gold" ? "btn-gold" : "btn-primary"} mt-6`}>
                  {p.ctaLabel} <ArrowRight className="size-4" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* RECENTES */}
      <section className="container-x mt-20">
        <SectionHead title="Adicionados recentemente" subtitle="Novidades fresquinhas dos nossos vendedores" href="/produtos" />
        {recent.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{recent.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        ) : (
          <p className="card p-10 text-center text-white/50">Nenhum produto publicado ainda.</p>
        )}
      </section>

      {/* VENDEDORES */}
      {sellers.length > 0 && (
        <section className="container-x mt-20">
          <SectionHead title="Vendedores autorizados" subtitle="Somente parceiros aprovados pela administração" href="/vendedores" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sellers.map((s) => (
              <Link key={s.id} href={`/loja/${s.id}`} className="card card-hover flex items-center gap-4 p-5">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-arcane-500 to-royal-600 font-display text-xl font-black text-white">{s.name[0]}</span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-semibold text-white">
                    {s.name} {s.verifiedSeller && <BadgeCheck className="size-4 text-royal-400" />}
                  </p>
                  <p className="line-clamp-1 text-sm text-white/50">{s.bio || "Vendedor autorizado Mythora"}</p>
                  <p className="mt-1 text-xs text-gold-300/80">{s._count.products} produtos · {s._count.sales} vendas concluídas</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* AVALIAÇÕES */}
      {reviews.length > 0 && (
        <section className="container-x mt-20">
          <SectionHead title="O que dizem os compradores" subtitle="Avaliações reais de compras concluídas" />
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.slice(0, 3).map((r) => (
              <figure key={r.id} className="card p-6">
                <Stars value={r.rating} />
                <blockquote className="mt-3 text-white/80">“{r.comment}”</blockquote>
                <figcaption className="mt-4 text-sm text-white/45">
                  {r.user.name.split(" ")[0]} · comprou <Link href={`/produto/${r.product.slug}`} className="text-gold-300 hover:underline">{r.product.title}</Link>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="container-x mt-20 grid gap-10 lg:grid-cols-3">
        <div>
          <h2 className="section-title">Perguntas frequentes</h2>
          <p className="mt-3 text-white/55">Ainda com dúvidas? Nossa equipe responde pelo suporte.</p>
          <Link href="/suporte" className="btn-ghost mt-6">Falar com o suporte</Link>
        </div>
        <div className="lg:col-span-2">
          <Faq items={GENERAL_FAQ} />
        </div>
      </section>

      {/* CTA APP */}
      <section className="container-x mt-20">
        <div className="relative overflow-hidden rounded-3xl border border-arcane-500/30 bg-gradient-to-r from-arcane-700/40 via-ink-850 to-royal-700/30 p-8 sm:p-12">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <h3 className="font-display text-3xl font-black text-white">Leve a Mythora no bolso</h3>
              <p className="mt-2 max-w-xl text-white/65">Compre, acompanhe pedidos e receba novidades pelo app Android oficial.</p>
            </div>
            <Link href="/app" className="btn-gold px-6 py-3 text-base">
              <Smartphone className="size-5" /> Baixar para Android
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHead({ title, subtitle, href }: { title: string; subtitle: string; href?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="section-title">{title}</h2>
        <p className="mt-1 text-sm text-white/50">{subtitle}</p>
      </div>
      {href && (
        <Link href={href} className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-gold-300 hover:text-gold-200 sm:inline-flex">
          Ver todos <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}
