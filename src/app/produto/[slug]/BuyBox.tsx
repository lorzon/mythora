"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Zap, Loader2 } from "lucide-react";
import { api } from "@/lib/client/api";
import { brl } from "@/lib/format";
import { useUI } from "@/components/Toaster";

export function BuyBox(props: { productId: string; priceCents: number; compareAtCents: number | null; stock: number; loggedIn: boolean; favorited: boolean; disabled: boolean }) {
  const router = useRouter();
  const { toast } = useUI();
  const [fav, setFav] = useState(props.favorited);
  const [busy, setBusy] = useState<"" | "cart" | "buy" | "fav">("");
  const off = props.compareAtCents && props.compareAtCents > props.priceCents;

  const needLogin = () => {
    router.push(`/entrar?next=${encodeURIComponent(location.pathname)}`);
  };

  const addToCart = async (buyNow: boolean) => {
    if (!props.loggedIn) return needLogin();
    setBusy(buyNow ? "buy" : "cart");
    try {
      await api("/api/cart", { body: { productId: props.productId, quantity: 1 } });
      if (buyNow) router.push("/carrinho");
      else {
        toast("success", "Adicionado ao carrinho!");
        router.refresh();
      }
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setBusy("");
    }
  };

  const toggleFav = async () => {
    if (!props.loggedIn) return needLogin();
    setBusy("fav");
    try {
      await api("/api/favorites", { method: fav ? "DELETE" : "POST", body: { productId: props.productId } });
      setFav(!fav);
      toast("success", fav ? "Removido dos favoritos" : "Salvo nos favoritos");
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="card relative overflow-hidden p-6">
      <div className="absolute -top-16 -right-16 size-40 rounded-full bg-gold-400/10 blur-3xl" />
      {off && <p className="text-sm text-white/40 line-through">{brl(props.compareAtCents!)}</p>}
      <p className="font-display text-4xl font-black text-gradient-gold">{brl(props.priceCents)}</p>
      <p className="mt-1 text-sm text-white/50">{props.stock > 0 ? `${props.stock} disponível(is)` : "Esgotado"}</p>
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <button onClick={() => addToCart(true)} disabled={props.disabled || props.stock < 1 || !!busy} className="btn-gold flex-1 py-3 text-base">
          {busy === "buy" ? <Loader2 className="size-5 animate-spin" /> : <Zap className="size-5" />} Comprar agora
        </button>
        <button onClick={() => addToCart(false)} disabled={props.disabled || props.stock < 1 || !!busy} className="btn-ghost flex-1 py-3">
          {busy === "cart" ? <Loader2 className="size-4 animate-spin" /> : <ShoppingBag className="size-4" />} Adicionar ao carrinho
        </button>
        <button onClick={toggleFav} disabled={!!busy} className="btn-ghost px-3.5 py-3" aria-label={fav ? "Remover dos favoritos" : "Favoritar"}>
          <Heart className={`size-5 ${fav ? "fill-red-500 text-red-500" : ""}`} />
        </button>
      </div>
    </div>
  );
}
