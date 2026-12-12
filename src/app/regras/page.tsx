import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
export const metadata: Metadata = { title: "Regras de produtos" };
export default function RulesPage() {
  return (
    <LegalPage title="Regras de produtos" updated="dezembro de 2026">
      <p>Para proteger compradores, vendedores e o próprio marketplace, todo anúncio passa por aprovação manual.</p>
      <h2>Permitido</h2>
      <ul><li>Contas Roblox de propriedade do próprio vendedor, com provas reais (fotos e vídeos) do que a conta tem;</li><li>Artes, ilustrações, thumbnails e designs criados pelo vendedor;</li><li>Guias, aulas, mentorias, edição de vídeo e serviços criativos.</li></ul>
      <h2>Regras para contas</h2>
      <ul><li>Somente vendedores autorizados pelo dono do Mythora, com CPF cadastrado (o CPF nunca aparece no site);</li><li>O anúncio precisa ter o nome da conta, o que ela tem, o preço e pelo menos 2 imagens de prova;</li><li>O login e a senha ficam criptografados e só aparecem para o comprador depois do pagamento confirmado;</li><li>O comprador deve trocar a senha e o e-mail da conta logo após receber.</li></ul>
      <h2>Proibido</h2>
      <ul><li>Contas roubadas, de terceiros ou recuperáveis pelo vendedor depois da venda;</li><li>Provas falsas ou editadas;</li><li>Uso de logotipos e marcas oficiais de terceiros sem autorização;</li><li>Conteúdo ofensivo ou que viole direitos autorais.</li></ul>
      <h2>Aviso importante</h2>
      <p>A venda de contas pode violar os Termos de Uso do Roblox. A Roblox pode banir contas vendidas ou transferidas, e provedores de pagamento podem restringir esse tipo de venda. Ao comprar ou vender, você declara estar ciente desse risco.</p>
    </LegalPage>
  );
}
