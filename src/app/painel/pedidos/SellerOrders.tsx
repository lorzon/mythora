"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Truck } from "lucide-react";
import { api } from "@/lib/client/api";
import { brl, dateTimeBR } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { useUI } from "@/components/Toaster";

type O = { id: string; code: string; status: string; totalCents: number; sellerNetCents: number; platformFeeCents: number; deliveryNote: string | null; createdAt: string; buyer: { name: string }; items: { title: string; quantity: number }[] };

export function SellerOrders({ orders }: { orders: O[] }) {
  const router = useRouter();
  const { toast } = useUI();
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState("ALL");
  const list = orders.filter((o) => filter === "ALL" || o.status === filter);
  const deliver = async (id: string) => {
    try {
      await api(`/api/seller/orders/${id}`, { method: "PATCH", body: { deliveryNote: note } });
      toast("success", "Pedido marcado como entregue");
      setOpen(null);
      setNote("");
      router.refresh();
    } catch (e) {
      toast("error", (e as Error).message);
    }
  };
  return (
    <div className="card p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-semibold text-white">Vendas e pedidos</h2>
        {[["ALL", "Todos"], ["PAID", "A entregar"], ["DELIVERED", "Entregues"], ["COMPLETED", "Concluídos"], ["PENDING_PAYMENT", "Aguardando Pix"]].map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter === v ? "border-gold-400/50 bg-gold-400/10 text-gold-200" : "border-white/10 text-white/60"}`}>{l}</button>
        ))}
      </div>
      <div className="divide-y divide-white/5">
        {list.map((o) => (
          <div key={o.id} className="py-4">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-mono text-xs text-white/40">#{o.code}</span>
              <span className="min-w-0 flex-1 text-white/85">{o.items.map((i) => `${i.title} ×${i.quantity}`).join(", ")} <span className="text-white/40">— {o.buyer.name}</span></span>
              <span className="text-xs text-white/40">{dateTimeBR(o.createdAt)}</span>
              <StatusBadge status={o.status} />
              <span className="text-right"><span className="block font-semibold text-gold-300">{brl(o.totalCents)}</span><span className="text-[11px] text-white/40">líquido {brl(o.sellerNetCents)}</span></span>
              {["PAID", "DELIVERED"].includes(o.status) && (
                <button onClick={() => { setOpen(open === o.id ? null : o.id); setNote(o.deliveryNote ?? ""); }} className="btn-primary px-3 py-1.5 text-xs"><Truck className="size-3.5" /> {o.status === "PAID" ? "Entregar" : "Editar entrega"}</button>
              )}
            </div>
            {open === o.id && (
              <div className="mt-3 rounded-xl border border-white/10 p-4">
                <label className="label">Mensagem de entrega (link do arquivo, horário da aula, instruções...)</label>
                <textarea className="input min-h-24" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
                <div className="mt-3 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setOpen(null)}>Cancelar</button><button className="btn-gold" onClick={() => deliver(o.id)}>Confirmar entrega</button></div>
              </div>
            )}
          </div>
        ))}
        {!list.length && <p className="py-10 text-center text-white/45">Nenhum pedido neste filtro.</p>}
      </div>
    </div>
  );
}
