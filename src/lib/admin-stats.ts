import { prisma } from "./db";

export async function getAdminStats() {
  const paidStatuses = ["PAID", "DELIVERED", "COMPLETED"] as const;
  const since = new Date(Date.now() - 29 * 86400000);
  since.setHours(0, 0, 0, 0);
  const [revenue, orders, paidOrders, published, pending, users, sellers, openReports, openTickets, recentOrders, recentLogs, daily] = await Promise.all([
    prisma.order.aggregate({ where: { status: { in: [...paidStatuses] } }, _sum: { totalCents: true, platformFeeCents: true } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: { in: [...paidStatuses] } } }),
    prisma.product.count({ where: { status: "APPROVED" } }),
    prisma.product.count({ where: { status: "PENDING" } }),
    prisma.user.count(),
    prisma.user.count({ where: { role: { in: ["SELLER", "ADMIN", "OWNER"] } } }),
    prisma.report.count({ where: { status: "OPEN" } }),
    prisma.supportTicket.count({ where: { status: "OPEN" } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { buyer: { select: { name: true } }, seller: { select: { name: true } } } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { actor: { select: { name: true } } } }),
    prisma.order.findMany({ where: { status: { in: [...paidStatuses] }, paidAt: { gte: since } }, select: { paidAt: true, totalCents: true } }),
  ]);
  const series = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(since.getTime() + i * 86400000);
    return { date: d.toISOString().slice(0, 10), label: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), cents: 0, orders: 0 };
  });
  for (const o of daily) {
    const key = o.paidAt!.toISOString().slice(0, 10);
    const row = series.find((s) => s.date === key);
    if (row) {
      row.cents += o.totalCents;
      row.orders++;
    }
  }
  return {
    totals: {
      revenueCents: revenue._sum.totalCents ?? 0,
      platformFeeCents: revenue._sum.platformFeeCents ?? 0,
      orders,
      paidOrders,
      published,
      pending,
      users,
      sellers,
      openReports,
      openTickets,
    },
    series,
    recentOrders,
    recentLogs,
  };
}
