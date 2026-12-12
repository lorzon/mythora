"use client";
import { useState } from "react";
import { Flag } from "lucide-react";
import { api } from "@/lib/client/api";
import { useUI } from "@/components/Toaster";

const REASONS = [
  ["conteudo_proibido", "Conteúdo proibido ou conta roubada"],
  ["golpe", "Suspeita de golpe"],
  ["informacao_falsa", "Informação falsa"],
  ["direitos_autorais", "Violação de direitos autorais"],
  ["outro", "Outro motivo"],
];

export function ReportButton({ productId }: { productId: string }) {
  const { toast } = useUI();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("conteudo_proibido");
  const [details, setDetails] = useState("");
  const send = async () => {
    try {
      await api("/api/reports", { body: { productId, reason, details } });
      toast("success", "Denúncia enviada. Obrigado por ajudar a manter a comunidade segura.");
      setOpen(false);
    } catch (e) {
      toast("error", (e as Error).message);
    }
  };
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-xs text-white/40 hover:text-red-300">
        <Flag className="size-3.5" /> Denunciar anúncio
      </button>
    );
  return (
    <div className="card space-y-3 p-4">
      <p className="font-semibold text-white">Denunciar anúncio</p>
      <select value={reason} onChange={(e) => setReason(e.target.value)} className="input">
        {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <textarea value={details} onChange={(e) => setDetails(e.target.value)} className="input min-h-20" placeholder="Detalhes (opcional)" maxLength={1000} />
      <div className="flex justify-end gap-2">
        <button onClick={() => setOpen(false)} className="btn-ghost">Cancelar</button>
        <button onClick={send} className="btn-danger">Enviar denúncia</button>
      </div>
    </div>
  );
}
