"use client";
import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Loader2, Lock, Mail } from "lucide-react";
import { api } from "@/lib/client/api";
import { LogoMark } from "./Logo";

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="container-x grid min-h-[75vh] place-items-center py-12">
      <div className="card w-full max-w-md animate-fade-up p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto w-fit"><LogoMark size={52} /></div>
          <h1 className="mt-4 font-display text-2xl font-black text-white">{title}</h1>
          <p className="mt-1 text-sm text-white/50">{subtitle}</p>
        </div>
        {children}
        <p className="mt-6 text-center text-sm text-white/50"><Link href="/entrar" className="font-semibold text-gold-300 hover:underline">Voltar para o login</Link></p>
      </div>
    </div>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ message: string }>("/api/auth/forgot", { body: { email } });
      setMsg(r.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Shell title="Esqueci minha senha" subtitle="Enviaremos um link para você criar uma nova senha">
      {msg ? (
        <p className="flex gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200"><CheckCircle2 className="size-5 shrink-0" /> {msg}</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">E-mail da conta</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/40" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input pl-10" placeholder="voce@email.com" autoComplete="email" />
            </div>
          </div>
          {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
          <button disabled={busy} className="btn-primary w-full py-3">{busy && <Loader2 className="size-4 animate-spin" />} Enviar link</button>
        </form>
      )}
    </Shell>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPw) return setError("As senhas não são iguais");
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/reset", { body: { token, password } });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Shell title="Criar nova senha" subtitle="Escolha uma senha forte">
      {done ? (
        <div className="space-y-4">
          <p className="flex gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200"><CheckCircle2 className="size-5 shrink-0" /> Senha alterada! Agora é só entrar.</p>
          <Link href="/entrar" className="btn-primary w-full py-3">Entrar</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {[["Nova senha", password, setPassword], ["Repita a nova senha", confirmPw, setConfirmPw]].map(([label, value, set]) => (
            <div key={label as string}>
              <label className="label">{label as string}</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/40" />
                <input required type="password" minLength={10} value={value as string} onChange={(e) => (set as (v: string) => void)(e.target.value)} className="input pl-10" placeholder="Mínimo 10 caracteres, letras e números" autoComplete="new-password" />
              </div>
            </div>
          ))}
          {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
          <button disabled={busy || !token} className="btn-primary w-full py-3">{busy && <Loader2 className="size-4 animate-spin" />} Salvar nova senha</button>
        </form>
      )}
    </Shell>
  );
}
