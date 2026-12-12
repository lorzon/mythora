"use client";
import { useState } from "react";
import { Loader2, Search, X, ExternalLink } from "lucide-react";
import { api } from "@/lib/client/api";
import { useUI } from "../Toaster";

export type RobloxData = { userId: string; username: string; displayName: string; avatarUrl: string | null; headshotUrl: string | null };

export function RobloxLookup({ value, onChange }: { value: RobloxData | null; onChange: (v: RobloxData | null) => void }) {
  const { toast } = useUI();
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const lookup = async () => {
    if (!username.trim()) return;
    setBusy(true);
    try {
      const r = await api<{ profile: RobloxData & { description: string } }>(`/api/roblox/lookup?username=${encodeURIComponent(username.trim())}`);
      onChange({ userId: r.profile.userId, username: r.profile.username, displayName: r.profile.displayName, avatarUrl: r.profile.avatarUrl, headshotUrl: r.profile.headshotUrl });
      toast("success", "Perfil público importado do Roblox");
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (value)
    return (
      <div className="flex items-center gap-4 rounded-xl border border-royal-500/30 bg-gradient-to-r from-royal-600/15 to-arcane-600/10 p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value.avatarUrl ? <img src={value.avatarUrl} alt="" className="h-24 w-20 object-contain" /> : <div className="h-24 w-20 rounded-lg bg-ink-700" />}
        <div className="flex-1">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {value.headshotUrl && <img src={value.headshotUrl} alt="" className="size-8 rounded-full bg-ink-800" />}
            <div>
              <p className="font-semibold text-white">{value.displayName}</p>
              <p className="text-xs text-white/50">@{value.username} · ID {value.userId}</p>
            </div>
          </div>
          <a href={`https://www.roblox.com/users/${value.userId}/profile`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-royal-300 hover:underline">Ver perfil público <ExternalLink className="size-3" /></a>
        </div>
        <button type="button" onClick={() => onChange(null)} className="btn-ghost px-2.5" aria-label="Remover"><X className="size-4" /></button>
      </div>
    );
  return (
    <div>
      <div className="flex gap-2">
        <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), lookup())} placeholder="Nome de usuário Roblox (opcional)" maxLength={20} />
        <button type="button" onClick={lookup} disabled={busy} className="btn-ghost shrink-0">{busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />} Buscar</button>
      </div>
      <p className="mt-2 text-xs text-white/40">Usamos só a API pública oficial: nome, display name, ID e avatar. Nunca peça ou informe senhas.</p>
    </div>
  );
}
