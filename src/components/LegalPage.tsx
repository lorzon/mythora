import type { ReactNode } from "react";
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="font-display text-4xl font-black text-white">{title}</h1>
      <p className="mt-2 text-sm text-white/40">Última atualização: {updated}</p>
      <div className="card mt-8 space-y-4 p-8 text-sm leading-relaxed text-white/70 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-white [&_li]:ml-5 [&_li]:list-disc">{children}</div>
      <p className="mt-4 text-xs text-white/35">Modelo inicial. Revise com um advogado antes de publicar oficialmente.</p>
    </div>
  );
}
