import Link from "next/link";
import type { ReactNode } from "react";

export function PanelShell({ title, badge, nav, children }: { title: string; badge: ReactNode; nav: { href: string; label: string; icon: ReactNode }[]; children: ReactNode }) {
  return (
    <div className="container-x py-8">
      <div className="mb-6 flex items-center gap-3">
        {badge}
        <h1 className="font-display text-2xl font-black text-white">{title}</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="card flex h-fit gap-1 overflow-x-auto p-2 lg:sticky lg:top-24 lg:flex-col">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-white/70 hover:bg-white/5 hover:text-white">
              {n.icon} {n.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon }: { label: string; value: string; hint?: string; icon?: ReactNode }) {
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="absolute -top-6 -right-6 size-20 rounded-full bg-arcane-500/10 blur-xl" />
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold tracking-wide text-white/50 uppercase">{label}</p>
        <span className="text-gold-300">{icon}</span>
      </div>
      <p className="mt-2 font-display text-2xl font-black text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-white/40">{hint}</p>}
    </div>
  );
}
