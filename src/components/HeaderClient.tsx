"use client";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Search, ShoppingBag, Heart, Menu, X, LayoutDashboard, Shield, LogOut, User, Smartphone, LifeBuoy, Package } from "lucide-react";
import { api } from "@/lib/client/api";

const NAV = [
  { href: "/produtos", label: "Produtos" },
  { href: "/vendedores", label: "Vendedores" },
  { href: "/#promocoes", label: "Promoções" },
  { href: "/faq", label: "Ajuda" },
  { href: "/app", label: "App Android" },
];

export function HeaderClient({ user, cartCount }: { user: { name: string; isSeller: boolean; isAdmin: boolean } | null; cartCount: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [pathname]);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/produtos${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/");
    router.refresh();
  };

  return (
    <>
      <nav className="hidden items-center gap-1 lg:flex">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-white/5 hover:text-white ${pathname === n.href ? "text-white" : "text-white/65"}`}>
            {n.label}
          </Link>
        ))}
      </nav>
      <form onSubmit={search} className="relative ml-auto hidden max-w-xs flex-1 md:block">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/40" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produtos..." className="input py-2 pl-9" aria-label="Buscar produtos" />
      </form>
      <div className="ml-auto flex items-center gap-1.5 md:ml-0">
        {user && (
          <Link href="/conta/favoritos" className="btn-ghost hidden px-2.5 sm:inline-flex" aria-label="Favoritos">
            <Heart className="size-4" />
          </Link>
        )}
        <Link href="/carrinho" className="btn-ghost relative px-2.5" aria-label="Carrinho">
          <ShoppingBag className="size-4" />
          {cartCount > 0 && <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-gold-400 text-[10px] font-bold text-ink-950">{cartCount}</span>}
        </Link>
        {user ? (
          <div className="relative">
            <button onClick={() => setMenu((m) => !m)} className="btn-ghost px-2.5" aria-haspopup="menu" aria-expanded={menu}>
              <span className="grid size-6 place-items-center rounded-full bg-gradient-to-br from-arcane-500 to-royal-500 text-xs font-bold">{user.name[0]?.toUpperCase()}</span>
              <span className="hidden max-w-24 truncate sm:inline">{user.name.split(" ")[0]}</span>
            </button>
            {menu && (
              <div className="card absolute right-0 mt-2 w-60 animate-fade-up p-1.5 shadow-2xl" role="menu">
                <MenuLink href="/conta" icon={<User className="size-4" />}>Minha conta</MenuLink>
                <MenuLink href="/conta/pedidos" icon={<Package className="size-4" />}>Meus pedidos</MenuLink>
                <MenuLink href="/conta/favoritos" icon={<Heart className="size-4" />}>Favoritos</MenuLink>
                <MenuLink href="/suporte" icon={<LifeBuoy className="size-4" />}>Suporte</MenuLink>
                {user.isSeller && <MenuLink href="/painel" icon={<LayoutDashboard className="size-4 text-gold-400" />}>Painel do vendedor</MenuLink>}
                {user.isAdmin && <MenuLink href="/admin" icon={<Shield className="size-4 text-arcane-400" />}>Administração</MenuLink>}
                <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-300 hover:bg-red-500/10">
                  <LogOut className="size-4" /> Sair
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link href="/entrar" className="btn-ghost hidden sm:inline-flex">Entrar</Link>
            <Link href="/cadastrar" className="btn-primary">Criar conta</Link>
          </>
        )}
        <button className="btn-ghost px-2.5 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Abrir menu">
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>
      {open && (
        <div className="absolute inset-x-0 top-16 border-b border-white/10 bg-ink-950/95 p-4 backdrop-blur-xl lg:hidden">
          <form onSubmit={search} className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/40" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produtos..." className="input pl-9" />
          </form>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-white/80 hover:bg-white/5">
              {n.href === "/app" && <Smartphone className="size-4" />}
              {n.label}
            </Link>
          ))}
          {!user && <Link href="/entrar" className="btn-ghost mt-2 w-full">Entrar</Link>}
        </div>
      )}
    </>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white" role="menuitem">
      {icon}
      {children}
    </Link>
  );
}
