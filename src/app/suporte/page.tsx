import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { dateTimeBR } from "@/lib/format";
import { NewTicket } from "./NewTicket";

export const metadata: Metadata = { title: "Suporte" };
const LABEL: Record<string, string> = { OPEN: "Aberto", ANSWERED: "Respondido", CLOSED: "Fechado" };

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ pedido?: string }> }) {
  const user = await requirePageUser("/suporte");
  const { pedido } = await searchParams;
  const tickets = await prisma.supportTicket.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } });
  return (
    <div className="container-x py-10">
      <h1 className="font-display text-3xl font-black text-white">Central de suporte</h1>
      <p className="mt-2 text-white/55">Abra um chamado e nossa equipe responde por aqui. Informe o código do pedido quando for sobre uma compra.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
        <div className="space-y-3">
          <h2 className="font-semibold text-white">Seus chamados</h2>
          {tickets.length === 0 && <p className="card p-8 text-white/50">Nenhum chamado ainda.</p>}
          {tickets.map((t) => (
            <Link key={t.id} href={`/suporte/${t.id}`} className="card card-hover flex items-center justify-between gap-4 p-5">
              <div>
                <p className="font-semibold text-white">{t.subject}</p>
                <p className="text-xs text-white/45">{t.orderCode ? `Pedido #${t.orderCode} · ` : ""}Atualizado em {dateTimeBR(t.updatedAt)}</p>
              </div>
              <span className={`badge ${t.status === "ANSWERED" ? "border-emerald-400/40 text-emerald-200" : t.status === "OPEN" ? "border-gold-400/40 text-gold-200" : "border-white/20 text-white/50"}`}>{LABEL[t.status]}</span>
            </Link>
          ))}
        </div>
        <NewTicket orderCode={pedido} />
      </div>
    </div>
  );
}
