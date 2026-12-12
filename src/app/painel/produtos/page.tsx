import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { brl, dateBR } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { DeleteProductButton } from "./DeleteProductButton";

export default async function SellerProducts() {
  const me = await requirePageUser("/painel/produtos", "SELLER");
  const products = await prisma.product.findMany({ where: { sellerId: me.id, status: { not: "ARCHIVED" } }, orderBy: { updatedAt: "desc" }, include: { category: { select: { name: true } } } });
  return (
    <div className="card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-semibold text-white">Meus produtos ({products.length})</h2>
        <Link href="/painel/produtos/novo" className="btn-gold"><PlusCircle className="size-4" /> Novo</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-white/40 uppercase"><tr><th className="py-2">Produto</th><th>Preço</th><th>Estoque</th><th>Status</th><th>Atualizado</th><th></th></tr></thead>
          <tbody className="divide-y divide-white/5">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="py-3">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={(p.images as string[])[0] ?? ""} alt="" className="h-10 w-14 rounded-md bg-ink-700 object-cover" />
                    <div><p className="font-medium text-white">{p.title}</p><p className="text-xs text-white/40">{p.category.name}</p></div>
                  </div>
                </td>
                <td className="text-gold-300">{brl(p.priceCents)}</td>
                <td className="text-white/70">{p.stock}</td>
                <td><StatusBadge status={p.status} kind="product" /></td>
                <td className="text-white/45">{dateBR(p.updatedAt)}</td>
                <td className="text-right whitespace-nowrap">
                  <Link href={`/produto/${p.slug}`} className="btn-ghost px-2.5 py-1.5 text-xs">Ver</Link>{" "}
                  <Link href={`/painel/produtos/${p.id}`} className="btn-ghost px-2.5 py-1.5 text-xs">Editar</Link>{" "}
                  <DeleteProductButton id={p.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!products.length && <p className="py-10 text-center text-white/45">Você ainda não cadastrou produtos.</p>}
      </div>
    </div>
  );
}
