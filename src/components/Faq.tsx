import { ChevronDown } from "lucide-react";

export const GENERAL_FAQ = [
  { q: "Como funciona a compra?", a: "Escolha o produto, adicione ao carrinho e pague com Pix. A confirmação é automática em segundos e o vendedor recebe o aviso para entregar pelo seu pedido." },
  { q: "O pagamento é seguro?", a: "Sim. Os pagamentos são processados pelo Mercado Pago, instituição autorizada pelo Banco Central. Não armazenamos dados bancários." },
  { q: "Quem pode vender aqui?", a: "Somente vendedores autorizados pela administração. Todo anúncio passa por aprovação antes de ser publicado." },
  { q: "Como recebo a conta que comprei?", a: "Assim que o Pix for confirmado, o login e a senha aparecem na página do seu pedido (Minha conta → Meus pedidos). Troque a senha e o e-mail da conta logo depois. Se algo não funcionar, abra um chamado no suporte antes de confirmar o recebimento." },
  { q: "E se eu não receber o que comprei?", a: "Abra um chamado no suporte informando o código do pedido. Analisamos o caso e, quando aplicável, o reembolso é feito pelo próprio Pix." },
  { q: "Tem aplicativo?", a: "Sim! Baixe o app Android na página “App Android” e compre pelo celular com a mesma conta." },
];

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="space-y-3">
      {items.map((f, i) => (
        <details key={i} className="card group p-0 open:border-arcane-500/30">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-white">
            {f.q}
            <ChevronDown className="size-4 shrink-0 text-white/50 transition group-open:rotate-180" />
          </summary>
          <p className="-mt-1 px-5 pb-5 text-sm leading-relaxed text-white/65">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
