import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
export const metadata: Metadata = { title: "Termos de uso" };
export default function TermsPage() {
  return (
    <LegalPage title="Termos de uso" updated="dezembro de 2026">
      <p>Ao usar a Mythora você concorda com estes termos.</p>
      <h2>1. O serviço</h2><p>A Mythora é um marketplace de produtos e serviços digitais oferecidos por vendedores autorizados. Não somos afiliados à Roblox Corporation nem aos criadores de qualquer jogo.</p>
      <h2>2. Contas</h2><p>Você é responsável por manter sua senha em sigilo. Contas podem ser suspensas em caso de fraude ou violação destas regras.</p>
      <h2>3. Compras e pagamentos</h2><p>Pagamentos são processados pelo Mercado Pago. O pedido é liberado após a confirmação do pagamento. Reembolsos são analisados pelo suporte conforme o Código de Defesa do Consumidor.</p>
      <h2>4. Vendedores</h2><p>Somente vendedores autorizados podem anunciar, e todos os anúncios seguem as Regras de produtos.</p>
      <h2>5. Contato</h2><p>Dúvidas: use a Central de suporte.</p>
    </LegalPage>
  );
}
