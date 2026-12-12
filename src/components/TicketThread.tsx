"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Send, ShieldCheck } from "lucide-react";
import { api } from "@/lib/client/api";
import { dateTimeBR } from "@/lib/format";
import { useUI } from "./Toaster";

type Ticket = { id: string; subject: string; status: string; orderCode: string | null; user: { name: string; email: string }; messages: { id: string; body: string; staff: boolean; createdAt: string; author: { name: string } }[] };

export function TicketThread({ id, back, staffView = false }: { id: string; back: string; staffView?: boolean }) {
  const { toast } = useUI();
  const [t, setT] = useState<Ticket | null>(null);
  const [body, setBody] = useState("");
  const load = useCallback(() => api<{ ticket: Ticket }>(`/api/support/${id}`).then((r) => setT(r.ticket)), [id]);
  useEffect(() => {
    load().catch((e) => toast("error", e.message));
  }, [load, toast]);
  const send = async (close = false) => {
    try {
      const r = await api<{ ticket: Ticket }>(`/api/support/${id}`, { body: { body: body.trim() || undefined, close } });
      setT(r.ticket);
      setBody("");
      toast("success", close ? "Chamado encerrado" : "Mensagem enviada");
    } catch (e) {
      toast("error", (e as Error).message);
    }
  };
  if (!t) return <div className="skeleton h-80" />;
  return (
    <div>
      <Link href={back} className="mb-4 inline-flex items-center gap-1 text-sm text-white/50 hover:text-white"><ArrowLeft className="size-4" /> Voltar</Link>
      <h1 className="font-display text-2xl font-black text-white">{t.subject}</h1>
      <p className="text-sm text-white/45">{t.orderCode ? `Pedido #${t.orderCode} · ` : ""}{staffView ? `${t.user.name} (${t.user.email})` : ""}</p>
      <div className="mt-6 space-y-3">
        {t.messages.map((m) => (
          <div key={m.id} className={`card max-w-[85%] p-4 ${m.staff ? "border-arcane-500/30 bg-arcane-500/10" : "ml-auto"}`}>
            <p className="flex items-center gap-1.5 text-xs text-white/50">{m.staff && <ShieldCheck className="size-3.5 text-arcane-300" />}{m.staff ? "Equipe Mythora" : m.author.name} · {dateTimeBR(m.createdAt)}</p>
            <p className="mt-1.5 text-sm whitespace-pre-line text-white/85">{m.body}</p>
          </div>
        ))}
      </div>
      {t.status !== "CLOSED" ? (
        <div className="card mt-6 p-4">
          <textarea className="input min-h-24" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Escreva sua mensagem" />
          <div className="mt-3 flex justify-between gap-2">
            <button className="btn-ghost" onClick={() => send(true)}>Encerrar chamado</button>
            <button className="btn-primary" disabled={!body.trim()} onClick={() => send(false)}><Send className="size-4" /> Enviar</button>
          </div>
        </div>
      ) : (
        <p className="card mt-6 p-4 text-center text-sm text-white/50">Chamado encerrado.</p>
      )}
    </div>
  );
}
