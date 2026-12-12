"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { api } from "@/lib/client/api";
import { useUI } from "@/components/Toaster";

const mask = (v: string) =>
  v
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

export function SellerData() {
  const { toast } = useUI();
  const [info, setInfo] = useState<{ hasCpf: boolean; cpfUpdatedAt: string | null } | null>(null);
  const [cpf, setCpf] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => api<{ hasCpf: boolean; cpfUpdatedAt: string | null }>("/api/seller/profile").then(setInfo);
  useEffect(() => {
    load().catch((e) => toast("error", e.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/seller/profile", { method: "PUT", body: { cpf } });
      toast("success", "CPF salvo com segurança");
      setCpf("");
      await load();
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="max-w-xl space-y-6">
      <h2 className="font-display text-xl font-bold text-white">Meus dados de vendedor</h2>
      <section className="card space-y-4 p-6">
        <p className="flex gap-2 text-sm text-white/70"><ShieldCheck className="size-5 shrink-0 text-emerald-400" /> Seu CPF é guardado criptografado. Ele nunca aparece no site nem para compradores. Só o dono do Mythora pode consultá-lo, em caso de problema com uma venda.</p>
        {info?.hasCpf && (
          <p className="flex items-center gap-2 text-sm text-emerald-300"><CheckCircle2 className="size-4" /> CPF cadastrado{info.cpfUpdatedAt ? ` em ${new Date(info.cpfUpdatedAt).toLocaleDateString("pt-BR")}` : ""}.</p>
        )}
        <form onSubmit={save} className="space-y-3">
          <div>
            <label className="label">{info?.hasCpf ? "Trocar CPF" : "CPF"}</label>
            <input className="input" inputMode="numeric" value={cpf} onChange={(e) => setCpf(mask(e.target.value))} placeholder="000.000.000-00" required autoComplete="off" />
          </div>
          <button className="btn-primary" disabled={busy || cpf.replace(/\D/g, "").length !== 11}>{busy && <Loader2 className="size-4 animate-spin" />} Salvar CPF</button>
        </form>
        <p className="text-xs text-white/40">Obrigatório para enviar anúncios para aprovação.</p>
      </section>
    </div>
  );
}
