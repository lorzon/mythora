"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Trash2, Loader2, ShieldCheck, ShoppingBag, Zap } from "lucide-react";
import { api } from "@/lib/client/api";
import { brl } from "@/lib/format";
import { useUI } from "@/components/Toaster";

type Cart = { items: { productId: string; quantity: number; product: { slug: string; title: string; priceCents: number; images: string[]; seller: { id: string; name: string } } }[]; totalCents: number };

export function CartView() {
  const router = useRouter();
  const { toast, confirm } = useUI();
  const [cart, setCart] = useState<Cart | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Cart>("/api/cart").then(setCart).catch((e) => toast("error", e.message));
  }, [toast]);

  const remove = async (productId: string) => {
    if (!(await confirm("Remover este item do carrinho?", { danger: true }))) return;
    setCart(await api<Cart>("/api/cart", { method: "DELETE", body: { productId } }));
    router.refresh();
  };

  const checkout = async () => {
    setBusy(true);
    try {
      const r = await api<{ orders: { id: string }[] }>("/api/orders/checkout", { method: "POST", body: {} });
      toast("success", r.orders.length > 1 ? `${r.orders.length} pedidos criados (um por vendedor).` : "Pedido criado! Pague com Pix.");
      router.push(r.orders.length > 1 ? "/conta/pedidos" : `/conta/pedidos/${r.orders[0].id}`);
      router.refresh();
    } catch (e) {
      toast("error", (e as Error).message);
      setBusy(false);
    }
  };

  const sellers = new Set(cart?.items.map((i) => i.product.seller.id));

  return (
    <div className="container-x py-10">
      <h1 className="font-display text-3xl font-black text-white">Seu carrinho</h1>
      {!cart ? (
        <div className="mt-8 space-y-3">{[0, 1].map((i) => <div key={i} className="skeleton h-28" />)}</div>
      ) : cart.items.length === 0 ? (
        <div className="card mt-8 p-12 text-center">
          <ShoppingBag className="mx-auto size-10 text-white/30" />
          <p className="mt-3 text-lg font-semibold text-white">Seu carrinho está vazio</p>
          <Link href="/produtos" className="btn-primary mt-5">Explorar produtos</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-3">
            {cart.items.map((i) => (
              <div key={i.productId} className="card flex animate-fade-up items-center gap-4 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.product.images[0] ?? ""} alt="" className="h-20 w-28 shrink-0 rounded-lg bg-ink-700 object-cover" />
                <div className="min-w-0 flex-1">
                  <Link href={`/produto/${i.product.slug}`} className="line-clamp-1 font-semibold text-white hover:text-gold-200">{i.product.title}</Link>
                  <p className="text-sm text-white/45">Vendedor: {i.product.seller.name} · Qtd. {i.quantity}</p>
                </div>
                <p className="font-display text-lg font-bold text-gold-300">{brl(i.product.priceCents * i.quantity)}</p>
                <button onClick={() => remove(i.productId)} className="btn-ghost px-2.5 text-red-300" aria-label="Remover"><Trash2 className="size-4" /></button>
              </div>
            ))}
          </div>
          <aside className="card h-fit p-6 lg:sticky lg:top-24">
            <h2 className="font-semibold text-white">Resumo</h2>
            <div className="mt-4 flex justify-between text-sm text-white/60"><span>Subtotal</span><span>{brl(cart.totalCents)}</span></div>
            <div className="mt-2 flex justify-between text-sm text-white/60"><span>Taxas</span><span>Grátis</span></div>
            <div className="mt-4 flex items-end justify-between border-t border-white/10 pt-4">
              <span className="text-white/70">Total</span>
              <span className="font-display text-3xl font-black text-gradient-gold">{brl(cart.totalCents)}</span>
            </div>
            {sellers.size > 1 && <p className="mt-3 rounded-lg bg-royal-500/10 p-3 text-xs text-royal-200">Itens de {sellers.size} vendedores: será gerado um Pix para cada vendedor.</p>}
            <button onClick={checkout} disabled={busy} className="btn-gold mt-5 w-full py-3 text-base">
              {busy ? <Loader2 className="size-5 animate-spin" /> : <Zap className="size-5" />} Pagar com Pix
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-white/40"><ShieldCheck className="size-3.5" /> Pagamento processado pelo Mercado Pago</p>
          </aside>
        </div>
      )}
    </div>
  );
}
