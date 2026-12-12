import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BadgeCheck, CalendarDays, ShieldCheck, Zap, Tag, User2, PackageCheck } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getProductPage } from "@/lib/product-page";
import { brl, dateBR, GENDER_LABEL, PRODUCT_STATUS_LABEL } from "@/lib/format";
import { Stars } from "@/components/Stars";
import { Faq } from "@/components/Faq";
import { Gallery } from "./Gallery";
import { BuyBox } from "./BuyBox";
import { ReportButton } from "./ReportButton";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const data = await getProductPage((await params).slug);
  if (!data) return { title: "Produto não encontrado" };
  return { title: data.product.title, description: data.product.shortDescription, openGraph: { images: data.product.images.slice(0, 1) } };
}

export default async function ProductPage({ params }: P) {
  const { slug } = await params;
  const user = await currentUser();
  const data = await getProductPage(slug, user);
  if (!data) notFound();
  const { product: p, reviews, rating, sold } = data;
  const favorited = user ? Boolean(await prisma.favorite.findUnique({ where: { userId_productId: { userId: user.id, productId: p.id } } })) : false;
  const characteristics = [
    { label: "Categoria", value: p.category.name },
    { label: "Gênero do personagem/conta", value: GENDER_LABEL[p.gender] },
    ...p.features,
  ];

  return (
    <div className="container-x py-8">
      <nav className="mb-6 text-sm text-white/45">
        <Link href="/produtos" className="hover:text-white">Produtos</Link> / <Link href={`/produtos?categoria=${p.category.slug}`} className="hover:text-white">{p.category.name}</Link> / <span className="text-white/70">{p.title}</span>
      </nav>
      {p.status !== "APPROVED" && (
        <div className="mb-6 rounded-xl border border-gold-400/30 bg-gold-400/10 p-4 text-sm text-gold-200">
          Pré-visualização — status: <b>{PRODUCT_STATUS_LABEL[p.status]}</b>. Só você e os administradores veem esta página.
        </div>
      )}
      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        <Gallery images={p.images} title={p.title} />
        <div className="space-y-6">
          <div>
            <span className="badge border-arcane-500/30 bg-arcane-500/10 text-arcane-300">{p.category.name}</span>
            <h1 className="mt-3 font-display text-3xl font-black text-white sm:text-4xl">{p.title}</h1>
            <p className="mt-3 text-white/65">{p.shortDescription}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-white/55">
              {rating.count > 0 && (
                <span className="flex items-center gap-2"><Stars value={rating.avg} /> {rating.avg.toFixed(1)} ({rating.count})</span>
              )}
              <span className="flex items-center gap-1.5"><PackageCheck className="size-4" /> {sold} vendido(s)</span>
              {p.publishedAt && <span className="flex items-center gap-1.5"><CalendarDays className="size-4" /> Publicado em {dateBR(p.publishedAt)}</span>}
            </div>
          </div>
          <BuyBox productId={p.id} priceCents={p.priceCents} compareAtCents={p.compareAtCents} stock={p.stock} loggedIn={Boolean(user)} favorited={favorited} disabled={p.status !== "APPROVED" || user?.id === p.seller.id} />
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="card flex items-center gap-2 p-3 text-white/70"><Zap className="size-4 text-gold-300" /> Pix com confirmação automática</div>
            <div className="card flex items-center gap-2 p-3 text-white/70"><ShieldCheck className="size-4 text-emerald-300" /> Suporte em caso de problema</div>
          </div>
          <Link href={`/loja/${p.seller.id}`} className="card card-hover flex items-center gap-4 p-4">
            <span className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-arcane-500 to-royal-600 font-display text-lg font-black">{p.seller.name[0]}</span>
            <div>
              <p className="text-xs text-white/45">Vendido por</p>
              <p className="flex items-center gap-1.5 font-semibold text-white">{p.seller.name} {p.seller.verifiedSeller && <BadgeCheck className="size-4 text-royal-400" />}</p>
              <p className="text-xs text-white/45">Vendedor desde {dateBR(p.seller.createdAt)}</p>
            </div>
          </Link>
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-10">
          <section>
            <h2 className="section-title text-xl sm:text-2xl">Descrição</h2>
            <div className="card mt-4 p-6 leading-relaxed whitespace-pre-line text-white/75">{p.description}</div>
          </section>
          {p.accountContents && (
            <section>
              <h2 className="section-title text-xl sm:text-2xl">O que a conta tem</h2>
              <div className="card mt-4 p-6 leading-relaxed whitespace-pre-line text-white/75">{p.accountContents}</div>
            </section>
          )}
          {p.videoUrls.length > 0 && (
            <section>
              <h2 className="section-title text-xl sm:text-2xl">Vídeos de prova</h2>
              <div className="mt-4 space-y-4">
                {p.videoUrls.map((u) => {
                  const yt = youtubeId(u);
                  return yt ? (
                    <div key={u} className="card aspect-video overflow-hidden">
                      <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${yt}`} title="Vídeo de prova" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
                    </div>
                  ) : (
                    <a key={u} href={u} target="_blank" rel="noopener noreferrer nofollow" className="card block p-4 text-sm break-all text-gold-300 hover:underline">▶ Assistir vídeo: {u}</a>
                  );
                })}
              </div>
            </section>
          )}
          {p.faq.length > 0 && (
            <section>
              <h2 className="section-title text-xl sm:text-2xl">Perguntas frequentes</h2>
              <div className="mt-4"><Faq items={p.faq} /></div>
            </section>
          )}
          <section>
            <h2 className="section-title text-xl sm:text-2xl">Avaliações</h2>
            {reviews.length ? (
              <div className="mt-4 space-y-3">
                {reviews.map((r) => (
                  <div key={r.id} className="card p-5">
                    <div className="flex items-center justify-between">
                      <Stars value={r.rating} />
                      <span className="text-xs text-white/40">{dateBR(r.createdAt)}</span>
                    </div>
                    <p className="mt-2 text-white/80">{r.comment}</p>
                    <p className="mt-2 text-xs text-white/45">— {r.author}, compra verificada</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="card mt-4 p-6 text-white/50">Ainda não há avaliações. Compradores podem avaliar após concluir o pedido.</p>
            )}
          </section>
        </div>
        <aside className="space-y-6">
          <section className="card p-6">
            <h3 className="flex items-center gap-2 font-semibold text-white"><Tag className="size-4 text-gold-300" /> Características</h3>
            <dl className="mt-4 divide-y divide-white/5">
              {characteristics.map((c, i) => (
                <div key={i} className="flex justify-between gap-4 py-2.5 text-sm">
                  <dt className="text-white/50">{c.label}</dt>
                  <dd className="text-right font-medium text-white">{c.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          {p.roblox && (
            <section className="card overflow-hidden">
              <div className="relative bg-gradient-to-br from-royal-600/40 via-arcane-600/30 to-ink-900 p-6 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.roblox.avatarUrl ? <img src={p.roblox.avatarUrl} alt={`Avatar de ${p.roblox.displayName}`} className="mx-auto h-56 object-contain drop-shadow-[0_10px_30px_rgba(139,92,246,0.6)]" /> : <User2 className="mx-auto size-24 text-white/30" />}
              </div>
              <div className="flex items-center gap-3 p-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.roblox.headshotUrl && <img src={p.roblox.headshotUrl} alt="" className="size-12 rounded-full border border-white/10 bg-ink-800" />}
                <div>
                  <p className="font-semibold text-white">{p.roblox.displayName}</p>
                  <p className="text-sm text-white/50">@{p.roblox.username} · ID {p.roblox.userId}</p>
                </div>
              </div>
              <p className="px-5 pb-5 text-xs text-white/35">Informações públicas obtidas pela API oficial do Roblox.</p>
            </section>
          )}
          {user && user.id !== p.seller.id && <ReportButton productId={p.id} />}
        </aside>
      </div>
    </div>
  );
}

function youtubeId(url: string) {
  const m = url.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m?.[1] ?? null;
}
