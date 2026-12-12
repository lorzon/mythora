"use client";
import { useState } from "react";
import { Check, Copy, Eye, KeyRound, Loader2 } from "lucide-react";
import { api } from "@/lib/client/api";
import { useUI } from "@/components/Toaster";

type Acc = { title: string; login: string; password: string };

/** Mostra o login e a senha da conta comprada (só depois do pagamento confirmado). */
export function AccountAccess({ orderId }: { orderId: string }) {
  const { toast } = useUI();
  const [accounts, setAccounts] = useState<Acc[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  const show = async () => {
    setBusy(true);
    try {
      setAccounts((await api<{ accounts: Acc[] }>(`/api/orders/${orderId}/access`)).accounts);
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const copy = async (k: string, v: string) => {
    await navigator.clipboard.writeText(v);
    setCopied(k);
    setTimeout(() => setCopied(""), 1500);
  };
  return (
    <div className="mt-4 rounded-xl border border-gold-400/30 bg-gold-400/5 p-4">
      <p className="flex items-center gap-2 font-semibold text-gold-200"><KeyRound className="size-4" /> Dados da conta comprada</p>
      {!accounts ? (
        <button onClick={show} disabled={busy} className="btn-gold mt-3">{busy ? <Loader2 className="size-4 animate-spin" /> : <Eye className="size-4" />} Ver login e senha</button>
      ) : (
        <div className="mt-3 space-y-3">
          {accounts.map((a, i) => (
            <div key={i} className="space-y-2">
              {accounts.length > 1 && <p className="text-sm text-white/60">{a.title}</p>}
              {[["Login", a.login], ["Senha", a.password]].map(([label, value]) => (
                <div key={label} className="flex items-center gap-2">
                  <span className="w-14 text-sm text-white/50">{label}</span>
                  <code className="flex-1 rounded-lg bg-ink-950 px-3 py-2 font-mono text-sm break-all text-white">{value}</code>
                  <button className="btn-ghost px-2.5" onClick={() => copy(`${i}${label}`, value)} aria-label={`Copiar ${label}`}>
                    {copied === `${i}${label}` ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
                  </button>
                </div>
              ))}
            </div>
          ))}
          <p className="text-xs text-white/50">Troque a senha e o e-mail da conta assim que entrar. Se algo não funcionar, abra um chamado no suporte antes de confirmar o recebimento.</p>
        </div>
      )}
    </div>
  );
}
