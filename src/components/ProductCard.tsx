import Link from "next/link";
import { Star, BadgeCheck } from "lucide-react";
import { brl } from "@/lib/format";

export type CardProduct = {
  slug: string;
  title: string;
  shortDescription: string;
  priceCents: number;
  compareAtCents: number | null;
  images: unknown;
  featured: boolean;
  category: { name: string };
  seller: { name: string; verifiedSeller: boolean };
  rating?: { avg: number; count: number };
};

export function firstImage(images: unknown): string | null {
  return Array.isArray(images) && typeof images[0] === "string" ? images[0] : null;
}

export function ProductCard({ p }: { p: CardProduct }) {
  const img = firstImage(p.images);
  const off = p.compareAtCents && p.compareAtCents > p.priceCents ? Math.round((1 - p.priceCents / p.compareAtCents) * 100) : 0;
  return (
    <Link href={`/produto/${p.slug}`} className="card card-hover group flex flex-col overflow-hidden">
      <div className="relative aspect-[3/2] overflow-hidden bg-gradient-to-br from-ink-700 to-ink-900">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={p.title} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="grid size-full place-items-center text-4xl">🍇</div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink-950/80 to-transparent" />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className="badge glass border-white/15 text-white/90">{p.category.name}</span>
          {p.featured && <span className="badge border-gold-400/40 bg-gold-400/15 text-gold-300">Destaque</span>}
        </div>
        {off > 0 && <span className="badge absolute top-3 right-3 border-emerald-400/40 bg-emerald-500/20 text-emerald-200">-{off}%</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-semibold text-white group-hover:text-gold-200">{p.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-white/55">{p.shortDescription}</p>
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            {off > 0 && <p className="text-xs text-white/40 line-through">{brl(p.compareAtCents!)}</p>}
            <p className="font-display text-xl font-extrabold text-gradient-gold">{brl(p.priceCents)}</p>
          </div>
          <div className="text-right text-xs text-white/50">
            {p.rating && p.rating.count > 0 && (
              <p className="flex items-center justify-end gap-1 text-gold-300">
                <Star className="size-3 fill-current" /> {p.rating.avg.toFixed(1)} <span className="text-white/40">({p.rating.count})</span>
              </p>
            )}
            <p className="flex items-center justify-end gap-1">
              {p.seller.verifiedSeller && <BadgeCheck className="size-3.5 text-royal-400" />}
              {p.seller.name}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
