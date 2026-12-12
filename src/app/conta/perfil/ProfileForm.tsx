"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useUI } from "@/components/Toaster";

export function ProfileForm({ name: n, bio: b, isSeller }: { name: string; bio: string; isSeller: boolean }) {
  const router = useRouter();
  const { toast } = useUI();
  const [name, setName] = useState(n);
  const [bio, setBio] = useState(b);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });

  const save = async (body: Record<string, string>, msg: string) => {
    try {
      await api("/api/auth/me", { method: "PATCH", body });
      toast("success", msg);
      router.refresh();
    } catch (e) {
      toast("error", (e as Error).message);
    }
  };

  return (
    <div className="mt-6 grid gap-6 xl:grid-cols-2">
      <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); save({ name, bio }, "Perfil atualizado"); }}>
        <h3 className="font-semibold text-white">Dados do perfil</h3>
        <div><label className="label">Nome</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
        {isSeller && <div><label className="label">Bio da loja</label><textarea className="input min-h-24" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={400} /></div>}
        <button className="btn-primary">Salvar</button>
      </form>
      <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); save(pw, "Senha alterada. Outras sessões foram encerradas."); setPw({ currentPassword: "", newPassword: "" }); }}>
        <h3 className="font-semibold text-white">Alterar senha</h3>
        <div><label className="label">Senha atual</label><input type="password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></div>
        <div><label className="label">Nova senha</label><input type="password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" placeholder="10+ caracteres, letras e números" /></div>
        <button className="btn-ghost">Alterar senha</button>
      </form>
    </div>
  );
}
