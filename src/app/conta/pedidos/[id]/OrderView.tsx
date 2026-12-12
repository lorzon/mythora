"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Copy, Check, Loader2, Clock, CheckCircle2, PartyPopper, RefreshCw, FlaskConical, Star, LifeBuoy } from "lucide-react";
import { api } from "@/lib/client/api";
import { brl, dateTimeBR } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { useUI } from "@/components/Toaster";
import { AccountAccess } from "./AccountAccess";

type Order = {
  id: string;
  code: string;
  status: string;
  totalCents: number;
  deliveryNote: string | null;
  createdAt: string;
  paidAt: string | null;
  seller: { name: string };
  items: { id: string; title: string; unitCents: number; quantity: number; hasAccess?: boolean; product: { slug: string; images: string[] } }[];
  payments: { id: string; status: string; provider: string; qrCode: string | null; qrCodeBase64: string | null; expiresAt: string | null }[];
  review: { id: string } | null;
};

export function OrderView({ id }: { id: string }) {
  const { toast, confirm } = useUI();
  const [order, setOrder] = useState<Order | null>(null);
  const [simulator, setSimulator] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const load = useCallback(async () => {
    const r = await api<{ order: Order; simulator: boolean }>(`/api/orders/${id}`);
    setOrder(r.order);
    setSimulator(r.simulator);
    return r.order;
  }, [id]);

  useEffect(() => {
    load().catch((e) => toast("error", e.message));
  }, [load, toast]);

  // Confirmação automática: consulta o status a cada 5s enquanto aguarda o Pix.
  useEffect(() => {
    if (order?.status !== "PENDING_PAYMENT") return;
    const t = setInterval(async () => {
      const o = await load().catch(() => null);
      if (o && o.status === "PAID") toast("success", "Pagamento confirmado! 🎉");
    }, 5000);
    return () => clearInterval(t);
  }, [order?.status, load, toast]);

  const run = async (key: string, fn: () => Promise<unknown>, msg?: string) => {
    setBusy(key);
    try {
      await fn();
      if (msg) toast("success", msg);
      await load();
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setBusy("");
    }
  };

  if (!order) return <div className="space-y-3"><div className="skeleton h-40" /><div className="skeleton h-64" /></div>;
  const pay = order.payments[0];
  const pixActive = order.status === "PENDING_PAYMENT" && pay?.status === "PENDING" && pay.qrCode;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-white/40">Pedido #{order.code}</p>
          <h2 className="font-display text-2xl font-black text-white">{brl(order.totalCents)}</h2>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {order.status === "PENDING_PAYMENT" && (
        <div className="card overflow-hidden">
          <div className="border-b border-white/5 bg-gradient-to-r from-gold-400/10 to-transparent p-5">
            <p className="flex items-center gap-2 font-semibold text-white"><Clock className="size-4 text-gold-300" /> Pague com Pix para liberar seu pedido</p>
            <p className="mt-1 text-sm text-white/55">Abra o app do seu banco, escolha Pix &gt; Ler QR Code ou Copia e Cola. A confirmação é automática.</p>
          </div>
          {pixActive ? (
            <div className="grid gap-6 p-6 md:grid-cols-[240px_1fr]">
              <div className="rounded-2xl bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`data:image/png;base64,${pay.qrCodeBase64}`} alt="QR Code Pix" className="w-full" />
              </div>
              <div className="space-y-4">
                <div>
                  <label className="label">Pix copia e cola</label>
                  <div className="flex gap-2">
                    <input readOnly value={pay.qrCode!} className="input font-mono text-xs" onFocus={(e) => e.target.select()} />
                    <button
                      className="btn-gold shrink-0"
                      onClick={async () => {
                        await navigator.clipboard.writeText(pay.qrCode!);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                    >
                      {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copiado" : "Copiar"}
                    </button>
                  </div>
                </div>
                <p className="flex items-center gap-2 text-sm text-white/55"><Loader2 className="size-4 animate-spin text-royal-400" /> Aguardando confirmação do pagamento...</p>
                {pay.expiresAt && <p className="text-xs text-white/40">Válido até {dateTimeBR(pay.expiresAt)}</p>}
                {simulator && pay.provider === "simulador" && (
                  <div className="rounded-xl border border-dashed border-gold-400/40 bg-gold-400/5 p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-gold-200"><FlaskConical className="size-4" /> Modo de teste local</p>
                    <p className="mt-1 text-xs text-white/55">O Mercado Pago ainda não foi configurado, então este QR Code NÃO é um Pix real. Use o botão abaixo para simular a aprovação.</p>
                    <button className="btn-ghost mt-3" disabled={!!busy} onClick={() => run("sim", () => api(`/api/orders/${id}/simulate`, { method: "POST", body: {} }), "Pagamento simulado aprovado")}>
                      Simular pagamento aprovado
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6">
              <button className="btn-gold" disabled={!!busy} onClick={() => run("pix", () => api(`/api/orders/${id}/pix`, { method: "POST", body: {} }))}>
                {busy === "pix" ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Gerar Pix
              </button>
            </div>
          )}
        </div>
      )}

      {order.status === "EXPIRED" && (
        <div className="card p-6">
          <p className="text-white/70">O Pix expirou. Gere um novo código para pagar.</p>
          <button className="btn-gold mt-4" disabled={!!busy} onClick={() => run("pix", () => api(`/api/orders/${id}/pix`, { method: "POST", body: {} }))}>Gerar novo Pix</button>
        </div>
      )}

      {["PAID", "DELIVERED", "COMPLETED"].includes(order.status) && (
        <div className="card p-6">
          <p className="flex items-center gap-2 font-semibold text-white">
            {order.status === "COMPLETED" ? <PartyPopper className="size-5 text-gold-300" /> : <CheckCircle2 className="size-5 text-emerald-400" />}
            {order.status === "PAID" ? "Pagamento confirmado! O vendedor foi avisado." : order.status === "DELIVERED" ? "O vendedor marcou como entregue." : "Pedido concluído."}
          </p>
          {order.items.some((i) => i.hasAccess) && <AccountAccess orderId={order.id} />}
          {order.deliveryNote && (
            <div className="mt-4 rounded-xl border border-arcane-500/30 bg-arcane-500/10 p-4">
              <p className="label">Mensagem de entrega do vendedor</p>
              <p className="text-sm whitespace-pre-line text-white/85">{order.deliveryNote}</p>
            </div>
          )}
          {order.status !== "COMPLETED" && (
            <button
              className="btn-primary mt-4"
              disabled={!!busy}
              onClick={async () => {
                if (await confirm("Confirme apenas se você já recebeu o produto ou serviço.", { title: "Confirmar recebimento?" })) run("confirm", () => api(`/api/orders/${id}/confirm`, { method: "POST", body: {} }), "Pedido concluído!");
              }}
            >
              Confirmar recebimento
            </button>
          )}
          {order.status === "COMPLETED" && !order.review && (
            <div className="mt-5 space-y-3 border-t border-white/5 pt-5">
              <p className="font-semibold text-white">Avalie sua compra</p>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setRating(n)} aria-label={`${n} estrelas`}>
                    <Star className={`size-7 ${n <= rating ? "fill-gold-400 text-gold-400" : "text-white/20"}`} />
                  </button>
                ))}
              </div>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} className="input min-h-24" placeholder="Conte como foi sua experiência" maxLength={1000} />
              <button className="btn-gold" disabled={!!busy} onClick={() => run("review", () => api("/api/reviews", { body: { orderId: id, rating, comment } }), "Obrigado pela avaliação!")}>Enviar avaliação</button>
            </div>
          )}
          {order.review && <p className="mt-4 text-sm text-emerald-300">✓ Você já avaliou esta compra.</p>}
        </div>
      )}

      <div className="card p-6">
        <h3 className="font-semibold text-white">Itens</h3>
        <div className="mt-4 divide-y divide-white/5">
          {order.items.map((i) => (
            <div key={i.id} className="flex items-center gap-4 py-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.product.images[0] ?? ""} alt="" className="h-14 w-20 rounded-lg bg-ink-700 object-cover" />
              <Link href={`/produto/${i.product.slug}`} className="flex-1 text-sm text-white hover:text-gold-200">{i.title} × {i.quantity}</Link>
              <span className="text-sm text-white/70">{brl(i.unitCents * i.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-1 text-sm text-white/50">
          <p>Vendedor: {order.seller.name}</p>
          <p>Criado em {dateTimeBR(order.createdAt)}{order.paidAt ? ` · Pago em ${dateTimeBR(order.paidAt)}` : ""}</p>
        </div>
      </div>
      <Link href={`/suporte?pedido=${order.code}`} className="btn-ghost"><LifeBuoy className="size-4" /> Preciso de ajuda com este pedido</Link>
    </div>
  );
}
