"use client";
import { useState } from "react";

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="card grid aspect-[3/2] place-items-center text-6xl">🍇</div>;
  return (
    <div>
      <div className="card overflow-hidden p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={images[i]} src={images[i]} alt={title} className="aspect-[3/2] w-full animate-fade-up rounded-xl object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, idx) => (
            <button key={src} onClick={() => setI(idx)} className={`shrink-0 overflow-hidden rounded-lg border-2 transition ${idx === i ? "border-gold-400" : "border-transparent opacity-60 hover:opacity-100"}`} aria-label={`Imagem ${idx + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-16 w-24 object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
