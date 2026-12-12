import Link from "next/link";
import type { ReactNode } from "react";
import { Package, Heart, User, LifeBuoy } from "lucide-react";
import { requirePageUser } from "@/lib/page-auth";

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const user = await requirePageUser("/conta");
  return (
    <div className="container-x py-10">
      <div className="mb-8">
        <p className="text-sm text-white/45">Olá,</p>
        <h1 className="font-display text-3xl font-black text-white">{user.name}</h1>
      </div>
      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="card flex h-fit gap-1 overflow-x-auto p-2 lg:flex-col">
          {[
            ["/conta/pedidos", "Meus pedidos", Package],
            ["/conta/favoritos", "Favoritos", Heart],
            ["/conta/perfil", "Perfil e senha", User],
            ["/suporte", "Suporte", LifeBuoy],
          ].map(([h, l, I]) => {
            const Icon = I as typeof Package;
            return (
              <Link key={h as string} href={h as string} className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-white/70 hover:bg-white/5 hover:text-white">
                <Icon className="size-4" /> {l as string}
              </Link>
            );
          })}
        </nav>
        <div>{children}</div>
      </div>
    </div>
  );
}
