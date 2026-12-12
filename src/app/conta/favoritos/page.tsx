import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { cardSelect, withRatings } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

export default async function FavoritesPage() {
  const user = await requirePageUser("/conta/favoritos");
  const favs = await prisma.favorite.findMany({ where: { userId: user.id, product: { status: "APPROVED" } }, orderBy: { createdAt: "desc" }, include: { product: { select: cardSelect } } });
  const items = await withRatings(favs.map((f) => f.product));
  return (
    <div>
      <h2 className="section-title text-2xl">Favoritos</h2>
      {items.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      ) : (
        <p className="card mt-6 p-10 text-center text-white/50">Nada por aqui ainda. Toque no ❤ de um produto para salvá-lo. <Link href="/produtos" className="text-gold-300 hover:underline">Ver produtos</Link></p>
      )}
    </div>
  );
}
