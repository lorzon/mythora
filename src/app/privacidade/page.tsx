import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
export const metadata: Metadata = { title: "Política de privacidade" };
export default function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidade (LGPD)" updated="dezembro de 2026">
      <h2>Dados que coletamos</h2><ul><li>Nome e e-mail para criar sua conta;</li><li>Histórico de pedidos e mensagens de suporte;</li><li>Endereço IP em registros de segurança (tentativas de login e ações administrativas).</li></ul>
      <h2>O que NÃO guardamos</h2><ul><li>Dados de cartão ou dados bancários;</li><li>CPF;</li><li>Senhas em texto: armazenamos apenas um hash seguro (bcrypt).</li></ul>
      <h2>Compartilhamento</h2><p>Compartilhamos com o Mercado Pago apenas o necessário para processar o pagamento (valor e e-mail).</p>
      <h2>Seus direitos</h2><p>Você pode solicitar acesso, correção ou exclusão dos seus dados pela Central de suporte.</p>
    </LegalPage>
  );
}
