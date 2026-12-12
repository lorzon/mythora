import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, handler, ok, parseJson, requireUser } from "@/lib/api";
import { hasRole } from "@/lib/auth";

async function load(id: string, me: { id: string; role: Parameters<typeof hasRole>[0] }) {
  const t = await prisma.supportTicket.findUnique({ where: { id }, include: { messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true } } } }, user: { select: { name: true, email: true } } } });
  if (!t || (t.userId !== me.id && !hasRole(me.role, "ADMIN"))) throw new ApiError(404, "Chamado não encontrado");
  return t;
}

export const GET = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req);
  return ok({ ticket: await load((await params).id, me) });
});

export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(req);
  const { id } = await params;
  const t = await load(id, me);
  const { body, close } = await parseJson(req, z.object({ body: z.string().trim().min(1).max(4000).optional(), close: z.boolean().optional() }));
  const staff = hasRole(me.role, "ADMIN") && t.userId !== me.id;
  if (body) await prisma.ticketMessage.create({ data: { ticketId: id, authorId: me.id, body, staff } });
  await prisma.supportTicket.update({ where: { id }, data: { status: close ? "CLOSED" : staff ? "ANSWERED" : "OPEN" } });
  return ok({ ticket: await load(id, me) });
});
