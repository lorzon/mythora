import Link from "next/link";
import { ShieldCheck, Zap, Lock } from "lucide-react";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-white/[0.06] bg-ink-900/60">
      <div className="container-x grid gap-10 py-14 md:grid-cols-5">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/55">
            Marketplace independente de produtos e serviços digitais para a comunidade de jogos de piratas e frutas. Vendedores verificados, pagamento via Pix e suporte de verdade.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="badge border-emerald-500/30 bg-emerald-500/10 text-emerald-300"><ShieldCheck className="size-3" /> Vendedores verificados</span>
            <span className="badge border-royal-500/30 bg-royal-500/10 text-royal-300"><Zap className="size-3" /> Pix instantâneo</span>
            <span className="badge border-gold-500/30 bg-gold-500/10 text-gold-300"><Lock className="size-3" /> HTTPS</span>
          </div>
        </div>
        <FooterCol title="Marketplace" links={[["Todos os produtos", "/produtos"], ["Vendedores", "/vendedores"], ["Baixar app Android", "/app"], ["Regras de produtos", "/regras"]]} />
        <FooterCol title="Ajuda" links={[["Perguntas frequentes", "/faq"], ["Suporte", "/suporte"], ["Meus pedidos", "/conta/pedidos"], ["Como comprar", "/faq#comprar"]]} />
        <FooterCol title="Legal" links={[["Termos de uso", "/termos"], ["Privacidade (LGPD)", "/privacidade"], ["Denunciar anúncio", "/faq#denuncias"]]} />
      </div>
      <div className="border-t border-white/[0.05]">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs text-white/40 sm:flex-row">
          <p>© {new Date().getFullYear()} Mythora Marketplace. Todos os direitos reservados.</p>
          <p>Não somos afiliados, patrocinados ou endossados pela Roblox Corporation ou pelos criadores de qualquer jogo.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h4 className="mb-4 text-xs font-bold tracking-[0.2em] text-gold-400 uppercase">{title}</h4>
      <ul className="space-y-2.5">
        {links.map(([l, h]) => (
          <li key={h}>
            <Link href={h} className="text-sm text-white/60 transition hover:text-white">{l}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
