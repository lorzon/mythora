import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { env } from "@/lib/env";
import { brl, dateTimeBR } from "@/lib/format";
import { StatCard } from "@/components/panel/PanelShell";
import { StatusBadge } from "@/components/StatusBadge";
import { PayoutConnect } from "./PayoutConnect";

export default async function PayoutsPage({ searchParams }: { searchParams: Promise<{ conectado?: string; erro?: string }> }) {
  const me = await requirePageUser("/painel/recebimentos", "SELLER");
  const sp = await searchParams;
  const acc = await prisma.sellerPayoutAccount.findUnique({ where: { userId: me.id }, select: { providerUserId: true, createdAt: true } });
  const payments = await prisma.payment.findMany({ where: { order: { sellerId: me.id } }, orderBy: { createdAt: "desc" }, take: 100, include: { order: { select: { code: true, sellerNetCents: true } } } });
  const approved = payments.filter((p) => p.status === "APPROVED");
  const platformCollected = approved.filter((p) => p.collector === "platform");
  return (
    <div className="space-y-6">
      {sp.conectado && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">Conta do Mercado Pago conectada! Novas vendas cairão direto na sua conta.</p>}
      {sp.erro && <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">Não foi possível conectar ({sp.erro}). Tente novamente ou fale com o administrador.</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pagamentos aprovados" value={String(approved.length)} />
        <StatCard label="Recebido direto (Mercado Pago)" value={brl(approved.filter((p) => p.collector !== "platform").reduce((s, p) => s + p.order.sellerNetCents, 0))} />
        <StatCard label="A repassar pela plataforma" value={brl(platformCollected.reduce((s, p) => s + p.order.sellerNetCents, 0))} hint="Vendas recebidas pela conta do marketplace" />
      </div>
      <PayoutConnect connected={acc ? { id: acc.providerUserId, since: acc.createdAt.toISOString() } : null} available={Boolean(env.mpClientId && env.mpClientSecret)} />
      <div className="card p-6">
        <h2 className="font-semibold text-white">Histórico de pagamentos</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-white/40 uppercase"><tr><th className="py-2">Pedido</th><th>Data</th><th>Status</th><th>Recebedor</th><th className="text-right">Valor</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 font-mono text-xs text-white/60">#{p.order.code}</td>
                  <td className="text-white/50">{dateTimeBR(p.createdAt)}</td>
                  <td><StatusBadge status={p.status} kind="raw" /></td>
                  <td className="text-white/60">{p.provider === "simulador" ? "Simulador (teste)" : p.collector === "platform" ? "Plataforma" : "Sua conta MP"}</td>
                  <td className="text-right text-gold-300">{brl(p.amountCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!payments.length && <p className="py-8 text-center text-white/45">Nenhum pagamento ainda.</p>}
        </div>
      </div>
    </div>
  );
}
