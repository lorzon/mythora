import type { ReactNode } from "react";
import { LayoutDashboard, Package, PlusCircle, ShoppingCart, Wallet, IdCard, Wand2, Store } from "lucide-react";
import { requirePageUser } from "@/lib/page-auth";
import { PanelShell } from "@/components/panel/PanelShell";

export const metadata = { title: "Painel do vendedor", robots: { index: false } };

export default async function SellerLayout({ children }: { children: ReactNode }) {
  await requirePageUser("/painel", "SELLER");
  return (
    <PanelShell
      title="Painel do vendedor"
      badge={<span className="badge border-gold-400/40 bg-gold-400/10 text-gold-300"><Store className="size-3" /> Vendedor autorizado</span>}
      nav={[
        { href: "/painel", label: "Visão geral", icon: <LayoutDashboard className="size-4" /> },
        { href: "/painel/produtos", label: "Meus produtos", icon: <Package className="size-4" /> },
        { href: "/painel/produtos/novo", label: "Novo produto", icon: <PlusCircle className="size-4" /> },
        { href: "/painel/artes", label: "Estúdio de artes IA", icon: <Wand2 className="size-4" /> },
        { href: "/painel/pedidos", label: "Vendas e pedidos", icon: <ShoppingCart className="size-4" /> },
        { href: "/painel/recebimentos", label: "Pagamentos", icon: <Wallet className="size-4" /> },
        { href: "/painel/dados", label: "Meus dados (CPF)", icon: <IdCard className="size-4" /> },
      ]}
    >
      {children}
    </PanelShell>
  );
}
