"use client";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X, Star } from "lucide-react";
import { api } from "@/lib/client/api";
import { useUI } from "../Toaster";

/** Diminui fotos grandes no próprio navegador (máx. 2048 px) para o envio caber no limite da hospedagem (~4 MB). */
async function shrink(file: File): Promise<Blob> {
  if (file.size <= 3 * 1024 * 1024 || !file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

export async function uploadFile(file: File) {
  const fd = new FormData();
  const data = await shrink(file);
  fd.append("file", data, data === file ? file.name : file.name.replace(/\.[^.]+$/, "") + ".jpg");
  return api<{ url: string }>("/api/uploads", { form: fd });
}

export function ImageUploader({ images, onChange }: { images: string[]; onChange: (v: string[]) => void }) {
  const { toast } = useUI();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const added: string[] = [];
    for (const f of Array.from(files).slice(0, 10 - images.length)) {
      try {
        added.push((await uploadFile(f)).url);
      } catch (e) {
        toast("error", `${f.name}: ${(e as Error).message}`);
      }
    }
    onChange([...images, ...added]);
    setBusy(false);
    if (ref.current) ref.current.value = "";
  };
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((src, i) => (
          <div key={src} className="group relative overflow-hidden rounded-xl border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="aspect-[3/2] w-full object-cover" />
            {i === 0 && <span className="badge absolute top-2 left-2 border-gold-400/40 bg-ink-950/80 text-gold-300">Principal</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/80 p-2 opacity-0 transition group-hover:opacity-100">
              {i > 0 && (
                <button type="button" onClick={() => onChange([src, ...images.filter((x) => x !== src)])} className="rounded-md bg-white/10 p-1.5 hover:bg-white/20" title="Tornar principal"><Star className="size-3.5" /></button>
              )}
              <button type="button" onClick={() => onChange(images.filter((x) => x !== src))} className="rounded-md bg-red-500/30 p-1.5 hover:bg-red-500/50" title="Remover"><X className="size-3.5" /></button>
            </div>
          </div>
        ))}
        {images.length < 10 && (
          <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="grid aspect-[3/2] place-items-center rounded-xl border-2 border-dashed border-white/15 text-white/50 transition hover:border-arcane-500/50 hover:text-white">
            {busy ? <Loader2 className="size-6 animate-spin" /> : <span className="flex flex-col items-center gap-1 text-xs"><ImagePlus className="size-6" /> Adicionar imagens</span>}
          </button>
        )}
      </div>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      <p className="mt-2 text-xs text-white/40">JPG, PNG ou WebP até 8 MB. Removemos metadados (como localização) automaticamente.</p>
    </div>
  );
}
