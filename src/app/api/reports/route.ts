import { prisma } from "@/lib/db";
import { handler, ok, parseJson, requireUser } from "@/lib/api";
import { reportSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";

export const POST = handler(async (req: Request) => {
  const me = await requireUser(req);
  rateLimit(`report:${me.id}`, 10, 60 * 60 * 1000);
  const data = await parseJson(req, reportSchema);
  await prisma.product.findUniqueOrThrow({ where: { id: data.productId } });
  await prisma.report.create({ data: { ...data, reporterId: me.id } });
  return ok({ ok: true }, 201);
});
