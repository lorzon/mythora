"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/client/api";
import { useUI } from "@/components/Toaster";

export function NewTicket({ orderCode }: { orderCode?: string }) {
  const router = useRouter();
  const { toast } = useUI();
  const [f, setF] = useState({ subject: orderCode ? `Ajuda com o pedido #${orderCode}` : "", message: "", orderCode: orderCode ?? "" });
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ ticket: { id: string } }>("/api/support", { body: f });
      toast("success", "Chamado aberto! Responderemos em breve.");
      router.push(`/suporte/${r.ticket.id}`);
    } catch (err) {
      toast("error", (err as Error).message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="card h-fit space-y-4 p-6">
      <h2 className="font-semibold text-white">Novo chamado</h2>
      <div><label className="label">Assunto</label><input required className="input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></div>
      <div><label className="label">Código do pedido (opcional)</label><input className="input font-mono" value={f.orderCode} onChange={(e) => setF({ ...f, orderCode: e.target.value })} placeholder="MY123456A" /></div>
      <div><label className="label">Mensagem</label><textarea required className="input min-h-32" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Descreva o que aconteceu" /></div>
      <button disabled={busy} className="btn-primary w-full">{busy && <Loader2 className="size-4 animate-spin" />} Enviar</button>
    </form>
  );
}
