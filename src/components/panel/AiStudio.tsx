"use client";
import { useRef, useState } from "react";
import { Wand2, Loader2, RefreshCw, Download, CheckCircle2, ImagePlus, Sparkles, Info } from "lucide-react";
import { api } from "@/lib/client/api";
import { useUI } from "../Toaster";
import { uploadFile } from "./ImageUploader";

const THEMES = [
  ["auto", "Automático (analisa a imagem)"],
  ["fantasia", "Fantasia"],
  ["epico", "Épico"],
  ["cinematografico", "Cinematográfico"],
  ["sombrio", "Sombrio"],
  ["tropical", "Tropical"],
  ["mistico", "Místico"],
  ["futurista", "Futurista"],
] as const;

type Result = { id: string; url: string; theme: string; engine: string; analysis: { palette: { hex: string; share: number }[]; vision: { subject: string; style: string; mood: string } | null } };

export function AiStudio(props: {
  sourceOptions: string[];
  title?: string;
  gender: string;
  features: string[];
  robloxAvatarUrl?: string | null;
  onUse?: (url: string) => void;
}) {
  const { toast } = useUI();
  const fileRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<string>(props.sourceOptions[0] ?? "");
  const [extraSources, setExtraSources] = useState<string[]>([]);
  const [theme, setTheme] = useState<string>("auto");
  const [useAvatar, setUseAvatar] = useState(true);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [variation, setVariation] = useState(0);
  const sources = Array.from(new Set([...props.sourceOptions, ...extraSources]));

  const generate = async (nextVariation: number) => {
    if (!source) return toast("error", "Escolha ou envie uma imagem de referência");
    setBusy(true);
    try {
      const r = await api<Result>("/api/ai/art", {
        body: { sourceImage: source, theme, title: props.title?.slice(0, 60), gender: props.gender, features: props.features.slice(0, 12), robloxAvatarUrl: useAvatar ? props.robloxAvatarUrl ?? null : null, variation: nextVariation },
      });
      setResults((x) => [r, ...x]);
      setSelected(r.url);
      setVariation(nextVariation);
      toast("success", "Arte gerada!");
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onUpload = async (f: File | undefined) => {
    if (!f) return;
    try {
      const { url } = await uploadFile(f);
      setExtraSources((x) => [...x, url]);
      setSource(url);
    } catch (e) {
      toast("error", (e as Error).message);
    }
  };

  const current = results.find((r) => r.url === selected);

  return (
    <div className="rounded-2xl border border-gold-400/25 bg-gradient-to-br from-gold-400/[0.06] via-arcane-600/[0.06] to-transparent p-5">
      <div className="flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-gold-300 to-gold-500 text-ink-950"><Sparkles className="size-5" /></span>
        <div>
          <h3 className="font-display font-bold text-white">Estúdio de artes com IA</h3>
          <p className="text-xs text-white/50">A IA analisa cores, estilo e elementos e cria um fundo profissional. A imagem original não é alterada.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          <div>
            <label className="label">1. Imagem de referência</label>
            <div className="grid grid-cols-4 gap-2">
              {sources.map((s) => (
                <button key={s} type="button" onClick={() => setSource(s)} className={`overflow-hidden rounded-lg border-2 ${s === source ? "border-gold-400" : "border-transparent opacity-60 hover:opacity-100"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s} alt="" className="aspect-square w-full object-cover" />
                </button>
              ))}
              <button type="button" onClick={() => fileRef.current?.click()} className="grid aspect-square place-items-center rounded-lg border-2 border-dashed border-white/15 text-white/50 hover:text-white" title="Enviar imagem">
                <ImagePlus className="size-5" />
              </button>
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => onUpload(e.target.files?.[0])} />
            <p className="mt-1.5 text-xs text-white/40">Dica: PNG com fundo transparente gera o melhor resultado.</p>
          </div>
          <div>
            <label className="label">2. Estilo visual</label>
            <select className="input" value={theme} onChange={(e) => setTheme(e.target.value)}>
              {THEMES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          {props.robloxAvatarUrl && (
            <label className="flex items-center gap-2 text-sm text-white/70">
              <input type="checkbox" checked={useAvatar} onChange={(e) => setUseAvatar(e.target.checked)} className="accent-gold-400" /> Incluir avatar Roblox na composição
            </label>
          )}
          <p className="flex items-start gap-1.5 text-xs text-white/45">
            <Info className="mt-0.5 size-3.5 shrink-0" /> Gênero usado: <b className="text-white/70">{props.gender === "MASCULINO" ? "Masculino" : props.gender === "FEMININO" ? "Feminino" : "Não informado (só aparência)"}</b> — vem do campo que você selecionou, nunca é presumido pela imagem.
          </p>
          <button type="button" onClick={() => generate(0)} disabled={busy || !source} className="btn-gold w-full py-3 text-base tracking-wide">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <Wand2 className="size-5" />} GERAR ARTE COM IA
          </button>
          {results.length > 0 && (
            <button type="button" onClick={() => generate(variation + 1)} disabled={busy} className="btn-ghost w-full">
              <RefreshCw className="size-4" /> Gerar outra versão
            </button>
          )}
        </div>

        <div>
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-ink-900">
            {busy && (
              <div className="absolute inset-0 z-10 grid place-items-center bg-ink-950/70 backdrop-blur-sm">
                <div className="text-center">
                  <Loader2 className="mx-auto size-8 animate-spin text-gold-300" />
                  <p className="mt-2 text-sm text-white/70">Analisando a imagem e compondo a arte...</p>
                </div>
              </div>
            )}
            {selected ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selected} alt="Arte gerada" className="aspect-[3/2] w-full animate-fade-up object-cover" />
            ) : (
              <div className="grid aspect-[3/2] place-items-center p-6 text-center text-sm text-white/40">A arte aparecerá aqui.</div>
            )}
          </div>
          {current && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="flex gap-1">{current.analysis.palette.slice(0, 6).map((c) => <span key={c.hex} className="size-5 rounded-full border border-white/20" style={{ background: c.hex }} title={c.hex} />)}</div>
              <span className="text-xs text-white/45">Tema: {current.theme} · Motor: {current.engine === "openai" ? "IA generativa" : "local"}</span>
              <div className="ml-auto flex gap-2">
                <a href={current.url} download={`arte-${current.id}.webp`} className="btn-ghost px-3 py-1.5 text-xs"><Download className="size-3.5" /> Salvar imagem</a>
                {props.onUse && (
                  <button type="button" onClick={() => { props.onUse!(current.url); toast("success", "Arte adicionada às imagens do anúncio"); }} className="btn-primary px-3 py-1.5 text-xs">
                    <CheckCircle2 className="size-3.5" /> Usar no anúncio
                  </button>
                )}
              </div>
            </div>
          )}
          {current?.analysis.vision && <p className="mt-2 text-xs text-white/45">Análise: {current.analysis.vision.subject} · {current.analysis.vision.style} · clima {current.analysis.vision.mood}</p>}
          {results.length > 1 && (
            <div className="mt-3">
              <p className="label">Escolha entre os resultados</p>
              <div className="grid grid-cols-4 gap-2">
                {results.map((r) => (
                  <button key={r.id} type="button" onClick={() => setSelected(r.url)} className={`overflow-hidden rounded-lg border-2 ${r.url === selected ? "border-gold-400" : "border-transparent opacity-60 hover:opacity-100"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.url} alt="" className="aspect-[3/2] w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
