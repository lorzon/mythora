"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Send, Save, AlertTriangle } from "lucide-react";
import { api, fromCents, toCents } from "@/lib/client/api";
import { useUI } from "../Toaster";
import { ImageUploader } from "./ImageUploader";
import { RobloxLookup, type RobloxData } from "./RobloxLookup";
import { AiStudio } from "./AiStudio";
import { StatusBadge } from "../StatusBadge";

type Initial = {
  id: string;
  status: string;
  rejectionReason: string | null;
  title: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  gender: string;
  features: { label: string; value: string }[];
  faq: { q: string; a: string }[];
  images: string[];
  roblox: RobloxData | null;
  accountContents: string;
  videoUrls: string[];
  accountLogin: string;
  hasAccountPassword: boolean;
};

const ACCOUNT_CATEGORY = "contas-roblox";

export function ProductForm({ categories, initial }: { categories: { id: string; name: string; slug: string }[]; initial?: Initial }) {
  const router = useRouter();
  const { toast, confirm } = useUI();
  const [f, setF] = useState({
    title: initial?.title ?? "",
    shortDescription: initial?.shortDescription ?? "",
    description: initial?.description ?? "",
    categoryId: initial?.categoryId ?? categories[0]?.id ?? "",
    price: initial ? fromCents(initial.priceCents) : "",
    compareAt: initial?.compareAtCents ? fromCents(initial.compareAtCents) : "",
    stock: initial?.stock ?? 1,
    gender: initial?.gender ?? "NAO_INFORMADO",
  });
  const [features, setFeatures] = useState(initial?.features ?? [{ label: "Entrega", value: "Até 48 horas" }]);
  const [faq, setFaq] = useState(initial?.faq ?? []);
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [roblox, setRoblox] = useState<RobloxData | null>(initial?.roblox ?? null);
  const [busy, setBusy] = useState<"" | "save" | "submit">("");
  const [acc, setAcc] = useState({ contents: initial?.accountContents ?? "", login: initial?.accountLogin ?? "", password: "" });
  const [videos, setVideos] = useState<string[]>(initial?.videoUrls?.length ? initial.videoUrls : [""]);
  const isAccount = categories.find((c) => c.id === f.categoryId)?.slug === ACCOUNT_CATEGORY;
  const set = (k: keyof typeof f, v: string | number) => setF((x) => ({ ...x, [k]: v }));

  const save = async (submit: boolean) => {
    const priceCents = toCents(f.price || "0");
    const compareAtCents = f.compareAt ? toCents(f.compareAt) : null;
    if (!Number.isFinite(priceCents)) return toast("error", "Preço inválido");
    if (submit && initial?.status === "APPROVED" && !(await confirm("Ao editar um produto publicado, ele volta para análise e sai do ar até ser aprovado novamente.", { title: "Enviar alterações?" }))) return;
    setBusy(submit ? "submit" : "save");
    try {
      const body = {
        title: f.title,
        shortDescription: f.shortDescription,
        description: f.description,
        categoryId: f.categoryId,
        priceCents,
        compareAtCents,
        stock: Number(f.stock),
        gender: f.gender,
        features: features.filter((x) => x.label.trim() && x.value.trim()),
        faq: faq.filter((x) => x.q.trim() && x.a.trim()),
        images,
        roblox,
        accountContents: isAccount ? acc.contents : "",
        accountLogin: isAccount ? acc.login : "",
        accountPassword: isAccount ? acc.password : "",
        videoUrls: videos.map((v) => v.trim()).filter(Boolean),
        submit,
      };
      if (initial) await api(`/api/seller/products/${initial.id}`, { method: "PATCH", body });
      else await api("/api/seller/products", { body });
      toast("success", submit ? "Enviado para aprovação! Você será avisado no painel." : "Rascunho salvo");
      router.push("/painel/produtos");
      router.refresh();
    } catch (e) {
      toast("error", (e as Error).message);
      setBusy("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-white">{initial ? "Editar produto" : "Novo produto"}</h2>
        {initial && <StatusBadge status={initial.status} kind="product" />}
      </div>
      {initial?.status === "REJECTED" && initial.rejectionReason && (
        <p className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> Recusado: {initial.rejectionReason}</p>
      )}
      <p className="rounded-xl border border-royal-500/25 bg-royal-500/10 p-4 text-sm text-royal-100">
        Todo anúncio passa pela aprovação do dono antes de aparecer no site. Anúncios falsos, contas roubadas ou provas enganosas são recusados e o vendedor é removido. <a href="/regras" target="_blank" className="underline">Ver regras</a>
      </p>

      <section className="card space-y-4 p-6">
        <h3 className="font-semibold text-white">Informações principais</h3>
        <div><label className="label">Nome do produto</label><input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={90} placeholder="Ex.: Ilustração épica do seu avatar" /></div>
        <div><label className="label">Resumo (aparece nos cards)</label><input className="input" value={f.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} maxLength={180} /></div>
        <div><label className="label">Descrição completa</label><textarea className="input min-h-40" value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={6000} placeholder="O que o comprador recebe, prazo, como funciona a entrega..." /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Categoria</label><select className="input" value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div>
            <label className="label">Gênero do personagem/conta</label>
            <select className="input" value={f.gender} onChange={(e) => set("gender", e.target.value)}>
              <option value="NAO_INFORMADO">Não informado</option>
              <option value="MASCULINO">Masculino</option>
              <option value="FEMININO">Feminino</option>
            </select>
          </div>
        </div>
        {isAccount && (
          <p className="rounded-lg border border-gold-400/30 bg-gold-400/5 p-3 text-xs text-gold-100">Conta Roblox: preencha a seção "Dados da conta" abaixo e envie pelo menos 2 imagens de prova. Cada conta é única (estoque 1).</p>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="label">Preço (R$)</label><input className="input" inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value)} placeholder="39,90" /></div>
          <div><label className="label">Preço “de” (opcional)</label><input className="input" inputMode="decimal" value={f.compareAt} onChange={(e) => set("compareAt", e.target.value)} placeholder="49,90" /></div>
          <div><label className="label">Estoque / vagas</label><input className="input" type="number" min={0} value={f.stock} onChange={(e) => set("stock", Number(e.target.value))} /></div>
        </div>
      </section>

      {isAccount && (
        <section className="card space-y-4 p-6">
          <h3 className="font-semibold text-white">Dados da conta</h3>
          <div>
            <label className="label">O que a conta tem no Roblox</label>
            <textarea className="input min-h-32" value={acc.contents} onChange={(e) => setAcc({ ...acc, contents: e.target.value })} maxLength={4000} placeholder="Ex.: Nível máximo, frutas (Dragon, Leopard...), espadas, raça V4, gamepasses, Robux gastos..." />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Login da conta (nome de usuário)</label><input className="input" value={acc.login} onChange={(e) => setAcc({ ...acc, login: e.target.value })} maxLength={120} autoComplete="off" /></div>
            <div>
              <label className="label">Senha da conta</label>
              <input className="input" type="password" value={acc.password} onChange={(e) => setAcc({ ...acc, password: e.target.value })} maxLength={120} autoComplete="new-password" placeholder={initial?.hasAccountPassword ? "Já salva — deixe vazio para manter" : ""} />
            </div>
          </div>
          <p className="text-xs text-white/50">O login e a senha ficam criptografados. Só o comprador vê, e só depois que o Pix for confirmado. Nem os administradores veem.</p>
        </section>
      )}

      <section className="card space-y-4 p-6">
        <h3 className="font-semibold text-white">Imagens{isAccount ? " de prova" : ""}</h3>
        <ImageUploader images={images} onChange={setImages} />
        <AiStudio
          sourceOptions={images}
          title={f.title}
          gender={f.gender}
          features={features.map((x) => `${x.label}: ${x.value}`)}
          robloxAvatarUrl={roblox?.avatarUrl}
          onUse={(url) => setImages((x) => (x.includes(url) ? x : [url, ...x].slice(0, 10)))}
        />
      </section>

      <section className="card space-y-3 p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white">Vídeos de prova (links)</h3>
          <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setVideos([...videos, ""])} disabled={videos.length >= 5}><Plus className="size-3.5" /> Adicionar</button>
        </div>
        <p className="text-sm text-white/50">Envie o vídeo para o YouTube (pode ser "não listado") ou Google Drive e cole o link aqui.</p>
        {videos.map((v, i) => (
          <div key={i} className="flex gap-2">
            <input className="input" value={v} onChange={(e) => setVideos(videos.map((x, j) => (j === i ? e.target.value : x)))} placeholder="https://youtu.be/..." maxLength={300} />
            <button type="button" className="btn-ghost px-2.5" onClick={() => setVideos(videos.filter((_, j) => j !== i))} aria-label="Remover"><Trash2 className="size-4" /></button>
          </div>
        ))}
      </section>

      <section className="card space-y-4 p-6">
        <h3 className="font-semibold text-white">{isAccount ? "Nome da conta no Roblox" : "Perfil Roblox (opcional)"}</h3>
        <p className="text-sm text-white/50">{isAccount ? "Busque o nome de usuário da conta: o avatar e o ID públicos aparecem no anúncio." : "Mostre o avatar público relacionado ao serviço (ex.: o avatar que será ilustrado)."}</p>
        <RobloxLookup value={roblox} onChange={setRoblox} />
      </section>

      <section className="card space-y-3 p-6">
        <div className="flex items-center justify-between"><h3 className="font-semibold text-white">Características</h3><button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setFeatures([...features, { label: "", value: "" }])} disabled={features.length >= 20}><Plus className="size-3.5" /> Adicionar</button></div>
        {features.map((ft, i) => (
          <div key={i} className="flex gap-2">
            <input className="input w-2/5" placeholder="Ex.: Formato" value={ft.label} onChange={(e) => setFeatures(features.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} maxLength={40} />
            <input className="input" placeholder="Ex.: PNG 4K" value={ft.value} onChange={(e) => setFeatures(features.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} maxLength={120} />
            <button type="button" className="btn-ghost px-2.5" onClick={() => setFeatures(features.filter((_, j) => j !== i))} aria-label="Remover"><Trash2 className="size-4" /></button>
          </div>
        ))}
      </section>

      <section className="card space-y-3 p-6">
        <div className="flex items-center justify-between"><h3 className="font-semibold text-white">Perguntas frequentes do produto</h3><button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setFaq([...faq, { q: "", a: "" }])} disabled={faq.length >= 15}><Plus className="size-3.5" /> Adicionar</button></div>
        {faq.map((it, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-white/5 p-3">
            <div className="flex gap-2"><input className="input" placeholder="Pergunta" value={it.q} onChange={(e) => setFaq(faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} maxLength={160} /><button type="button" className="btn-ghost px-2.5" onClick={() => setFaq(faq.filter((_, j) => j !== i))} aria-label="Remover"><Trash2 className="size-4" /></button></div>
            <textarea className="input" placeholder="Resposta" value={it.a} onChange={(e) => setFaq(faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} maxLength={800} />
          </div>
        ))}
        {!faq.length && <p className="text-sm text-white/40">Nenhuma pergunta adicionada.</p>}
      </section>

      <div className="sticky bottom-4 z-10 flex flex-wrap justify-end gap-3 rounded-2xl border border-white/10 bg-ink-900/90 p-3 backdrop-blur-xl">
        <button type="button" onClick={() => save(false)} disabled={!!busy || initial?.status === "APPROVED" || initial?.status === "PENDING"} className="btn-ghost" title={initial?.status === "APPROVED" ? "Produtos publicados só podem ser reenviados para análise" : ""}>
          {busy === "save" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Salvar rascunho
        </button>
        <button type="button" onClick={() => save(true)} disabled={!!busy} className="btn-gold">
          {busy === "submit" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Enviar para aprovação
        </button>
      </div>
    </div>
  );
}
