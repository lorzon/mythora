import type { Metadata } from "next";
import { Download, Smartphone, ShieldCheck, Bell, Zap, History } from "lucide-react";
import { prisma } from "@/lib/db";
import { dateBR } from "@/lib/format";

export const metadata: Metadata = { title: "Baixar app Android", description: "Baixe o app oficial da Mythora para Android." };

export default async function AppPage() {
  const releases = await prisma.appRelease.findMany({ where: { published: true }, orderBy: { versionCode: "desc" }, take: 10 });
  const latest = releases[0];
  return (
    <div className="container-x py-12">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <span className="badge border-emerald-400/30 bg-emerald-500/10 text-emerald-300"><Smartphone className="size-3" /> App oficial para Android</span>
          <h1 className="mt-4 font-display text-4xl font-black text-white sm:text-5xl">A Mythora inteira <span className="text-gradient-gold">na palma da mão</span></h1>
          <p className="mt-4 text-lg text-white/60">Catálogo, favoritos, carrinho, pagamento por Pix, histórico de pedidos e suporte — com a mesma conta do site.</p>
          {latest ? (
            <div className="mt-8">
              <a href={latest.fileUrl} className="btn-gold px-7 py-4 text-base" download>
                <Download className="size-5" /> Baixar APK — versão {latest.version}
              </a>
              <p className="mt-3 text-sm text-white/45">
                Publicado em {dateBR(latest.createdAt)}{latest.sizeBytes ? ` · ${(latest.sizeBytes / 1024 / 1024).toFixed(1)} MB` : ""}
              </p>
              {latest.sha256 && <p className="mt-1 font-mono text-[10px] break-all text-white/30">SHA-256: {latest.sha256}</p>}
            </div>
          ) : (
            <p className="card mt-8 p-5 text-white/60">O app está em preparação. Volte em breve!</p>
          )}
          <div className="mt-10 grid grid-cols-2 gap-3">
            {[[Zap, "Pix em 1 toque"], [Bell, "Status dos pedidos"], [ShieldCheck, "Login seguro"], [History, "Histórico completo"]].map(([I, l]) => {
              const Icon = I as typeof Zap;
              return <div key={l as string} className="card flex items-center gap-2 p-3 text-sm text-white/70"><Icon className="size-4 text-gold-300" /> {l as string}</div>;
            })}
          </div>
        </div>
        <div className="relative mx-auto">
          <div className="absolute -inset-10 rounded-full bg-gradient-to-tr from-arcane-600/40 to-royal-500/20 blur-3xl" />
          <div className="relative w-72 animate-float rounded-[2.5rem] border-8 border-ink-700 bg-ink-900 p-4 shadow-2xl">
            <div className="mx-auto mb-4 h-1.5 w-20 rounded-full bg-ink-700" />
            <div className="space-y-3">
              <div className="h-28 rounded-2xl bg-gradient-to-br from-arcane-600 to-royal-600 p-4"><p className="font-display font-black text-white">MYTHORA</p><p className="text-xs text-white/70">Poderes lendários</p></div>
              {[0, 1, 2].map((i) => <div key={i} className="flex gap-3 rounded-xl bg-ink-800 p-2"><div className="size-12 rounded-lg bg-gradient-to-br from-gold-400/60 to-arcane-500/60" /><div className="flex-1 space-y-1.5 py-1"><div className="h-2 w-3/4 rounded bg-white/20" /><div className="h-2 w-1/3 rounded bg-gold-400/50" /></div></div>)}
            </div>
          </div>
        </div>
      </div>
      <section className="mt-16 grid gap-8 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-semibold text-white">Como instalar</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-white/65">
            <li>Toque em “Baixar APK” no seu celular Android.</li>
            <li>Abra o arquivo baixado. Se pedir, permita “instalar apps desta fonte” para o navegador.</li>
            <li>Toque em Instalar e depois em Abrir.</li>
            <li>Entre com a mesma conta do site.</li>
          </ol>
          <p className="mt-4 text-xs text-white/40">Baixe somente por este site oficial. O app avisa quando houver uma nova versão.</p>
        </div>
        <div className="card p-6">
          <h2 className="font-semibold text-white">Histórico de versões</h2>
          <div className="mt-4 space-y-4">
            {releases.map((r) => (
              <div key={r.id} className="border-l-2 border-arcane-500/40 pl-4">
                <p className="text-sm font-semibold text-white">v{r.version} <span className="font-normal text-white/40">· {dateBR(r.createdAt)}</span></p>
                <p className="mt-1 text-sm whitespace-pre-line text-white/60">{r.changelog}</p>
              </div>
            ))}
            {!releases.length && <p className="text-sm text-white/50">Nenhuma versão publicada ainda.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
