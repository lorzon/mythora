import type { Metadata } from "next";
import { Faq, GENERAL_FAQ } from "@/components/Faq";
export const metadata: Metadata = { title: "Perguntas frequentes" };
const MORE = [
  { q: "Como comprar? (passo a passo)", a: "1) Crie sua conta. 2) Escolha o produto e clique em Comprar agora. 3) No carrinho, clique em Pagar com Pix. 4) Pague pelo QR Code ou Copia e Cola. 5) A confirmação é automática e o vendedor entrega pelo seu pedido. 6) Confirme o recebimento e avalie." },
  { q: "Como denunciar um anúncio?", a: "Na página do produto, clique em “Denunciar anúncio”. A equipe analisa todas as denúncias e remove anúncios que violem as regras." },
  { q: "Como me tornar vendedor?", a: "A venda é restrita a vendedores autorizados pelo proprietário do marketplace. Abra um chamado no suporte se quiser se candidatar." },
  { q: "Vocês guardam meu CPF ou dados bancários?", a: "Não. O pagamento é feito diretamente com o Mercado Pago. Não armazenamos dados bancários nem exibimos CPF." },
];
export default function FaqPage() {
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="font-display text-4xl font-black text-white">Perguntas frequentes</h1>
      <div id="comprar" className="mt-8 scroll-mt-24"><Faq items={[...MORE.slice(0, 1), ...GENERAL_FAQ]} /></div>
      <div id="denuncias" className="mt-3 scroll-mt-24"><Faq items={MORE.slice(1)} /></div>
    </div>
  );
}
