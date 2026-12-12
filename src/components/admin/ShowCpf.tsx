"use client";
import { useState } from "react";
import { Eye, Loader2 } from "lucide-react";
import { api } from "@/lib/client/api";
import { useUI } from "../Toaster";

/** Botão do proprietário para ver o CPF de um vendedor (cada consulta fica registrada). */
export function ShowCpf({ userId }: { userId: string }) {
  const { toast } = useUI();
  const [cpf, setCpf] = useState("");
  const [busy, setBusy] = useState(false);
  if (cpf) return <code className="rounded bg-ink-950 px-2 py-1 font-mono text-xs text-gold-200">{cpf}</code>;
  return (
    <button
      className="btn-ghost px-2.5 py-1 text-xs"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          setCpf((await api<{ cpf: string }>(`/api/admin/users/${userId}/cpf`)).cpf);
        } catch (e) {
          toast("error", (e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Eye className="size-3.5" />} Ver CPF
    </button>
  );
}
