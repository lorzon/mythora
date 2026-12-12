"use client";
import { useRouter } from "next/navigation";
import { Link2, Unlink, Wallet } from "lucide-react";
import { api } from "@/lib/client/api";
import { dateBR } from "@/lib/format";
import { useUI } from "@/components/Toaster";

export function PayoutConnect({ connected, available }: { connected: { id: string; since: string } | null; available: boolean }) {
  const router = useRouter();
  const { confirm, toast } = useUI();
  return (
    <div className="card p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-royal-500/15 text-royal-300"><Wallet className="size-5" /></span>
        <div className="flex-1">
          <h2 className="font-semibold text-white">Dados de recebimento</h2>
          <p className="mt-1 text-sm text-white/55">
            Conecte sua conta do Mercado Pago para receber cada venda direto, já com a comissão da plataforma descontada automaticamente. Não pedimos nem armazenamos CPF ou dados bancários — a verificação é feita pelo próprio Mercado Pago.
          </p>
          {connected ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="badge border-emerald-400/40 bg-emerald-500/10 text-emerald-200">Conectado · conta MP {connected.id} · desde {dateBR(connected.since)}</span>
              <button
                className="btn-danger px-3 py-1.5 text-xs"
                onClick={async () => {
                  if (!(await confirm("Novas vendas passarão a ser recebidas pela conta da plataforma e repassadas manualmente.", { title: "Desconectar Mercado Pago?", danger: true }))) return;
                  await api("/api/seller/payout", { method: "DELETE" }).catch((e) => toast("error", e.message));
                  router.refresh();
                }}
              >
                <Unlink className="size-3.5" /> Desconectar
              </button>
            </div>
          ) : available ? (
            <a href="/api/seller/payout/connect" className="btn-primary mt-4"><Link2 className="size-4" /> Conectar Mercado Pago</a>
          ) : (
            <p className="mt-4 rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-white/55">O recebimento direto ainda não foi habilitado pelo administrador. Por enquanto, as vendas são recebidas pela conta da plataforma e repassadas a você.</p>
          )}
        </div>
      </div>
    </div>
  );
}
