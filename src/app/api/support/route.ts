import { prisma } from "@/lib/db";
import { handler, ok, parseJson, requireUser } from "@/lib/api";
import { ticketSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";

export const GET = handler(async (req: Request) => {
  const me = await requireUser(req);
  return ok({ tickets: await prisma.supportTicket.findMany({ where: { userId: me.id }, orderBy: { updatedAt: "desc" } }) });
});

export const POST = handler(async (req: Request) => {
  const me = await requireUser(req);
  rateLimit(`ticket:${me.id}`, 10, 60 * 60 * 1000);
  const data = await parseJson(req, ticketSchema);
  const t = await prisma.supportTicket.create({
    data: { subject: data.subject, orderCode: data.orderCode || null, userId: me.id, messages: { create: { authorId: me.id, body: data.message } } },
  });
  return ok({ ticket: t }, 201);
});
