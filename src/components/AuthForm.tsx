"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Lock, Mail, User, Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/client/api";
import { LogoMark } from "./Logo";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", acceptTerms: false });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(mode === "login" ? "/api/auth/login" : "/api/auth/register", { body: mode === "login" ? { email: form.email, password: form.password } : form });
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="container-x grid min-h-[75vh] place-items-center py-12">
      <div className="card w-full max-w-md animate-fade-up p-8 shadow-[0_30px_100px_-30px_rgba(139,92,246,0.5)]">
        <div className="mb-6 text-center">
          <div className="mx-auto w-fit"><LogoMark size={52} /></div>
          <h1 className="mt-4 font-display text-2xl font-black text-white">{mode === "login" ? "Bem-vindo de volta" : "Crie sua conta"}</h1>
          <p className="mt-1 text-sm text-white/50">{mode === "login" ? "Entre para acompanhar seus pedidos" : "Leva menos de um minuto"}</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <Field icon={<User className="size-4" />} label="Nome">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input pl-10" placeholder="Como quer ser chamado" autoComplete="name" />
            </Field>
          )}
          <Field icon={<Mail className="size-4" />} label="E-mail">
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input pl-10" placeholder="voce@email.com" autoComplete="email" />
          </Field>
          <Field icon={<Lock className="size-4" />} label="Senha">
            <input required type={show ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input pr-10 pl-10" placeholder={mode === "register" ? "Mínimo 10 caracteres, letras e números" : "Sua senha"} autoComplete={mode === "login" ? "current-password" : "new-password"} />
            <button type="button" onClick={() => setShow(!show)} className="absolute top-1/2 right-3 -translate-y-1/2 text-white/40 hover:text-white" aria-label="Mostrar senha">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </Field>
          {mode === "login" && (
            <div className="-mt-2 text-right">
              <Link href="/esqueci-senha" className="text-xs text-white/50 hover:text-gold-300">Esqueci minha senha</Link>
            </div>
          )}
          {mode === "register" && (
            <label className="flex items-start gap-2 text-sm text-white/60">
              <input type="checkbox" checked={form.acceptTerms} onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })} className="mt-1 accent-arcane-500" />
              <span>Li e aceito os <Link href="/termos" className="text-gold-300 hover:underline">Termos de uso</Link> e a <Link href="/privacidade" className="text-gold-300 hover:underline">Política de privacidade</Link>.</span>
            </label>
          )}
          {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
          <button disabled={busy} className="btn-primary w-full py-3">
            {busy && <Loader2 className="size-4 animate-spin" />} {mode === "login" ? "Entrar" : "Criar conta"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-white/50">
          {mode === "login" ? (
            <>Não tem conta? <Link href={`/cadastrar${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-gold-300 hover:underline">Cadastre-se</Link></>
          ) : (
            <>Já tem conta? <Link href={`/entrar${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-gold-300 hover:underline">Entrar</Link></>
          )}
        </p>
      </div>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-white/40">{icon}</span>
        {children}
      </div>
    </div>
  );
}
