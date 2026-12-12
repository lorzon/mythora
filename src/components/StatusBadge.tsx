import { ORDER_STATUS_LABEL, PRODUCT_STATUS_LABEL } from "@/lib/format";

const COLORS: Record<string, string> = {
  PENDING_PAYMENT: "border-gold-400/40 bg-gold-400/10 text-gold-200",
  PENDING: "border-gold-400/40 bg-gold-400/10 text-gold-200",
  PAID: "border-royal-400/40 bg-royal-500/10 text-royal-200",
  DELIVERED: "border-arcane-400/40 bg-arcane-500/10 text-arcane-200",
  COMPLETED: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200",
  APPROVED: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200",
  DRAFT: "border-white/20 bg-white/5 text-white/60",
  CANCELLED: "border-white/20 bg-white/5 text-white/50",
  EXPIRED: "border-white/20 bg-white/5 text-white/50",
  ARCHIVED: "border-white/20 bg-white/5 text-white/50",
  REFUNDED: "border-red-400/40 bg-red-500/10 text-red-200",
  REJECTED: "border-red-400/40 bg-red-500/10 text-red-200",
};

export function StatusBadge({ status, kind = "order" }: { status: string; kind?: "order" | "product" | "raw" }) {
  const label = kind === "order" ? ORDER_STATUS_LABEL[status] : kind === "product" ? PRODUCT_STATUS_LABEL[status] : status;
  return <span className={`badge ${COLORS[status] ?? "border-white/20 text-white/60"}`}>{label ?? status}</span>;
}
