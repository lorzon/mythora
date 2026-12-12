import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, ok, parseJson, requireUser } from "@/lib/api";
import { cardSelect, withRatings } from "@/lib/catalog";

export const GET = handler(async (req: Request) => {
  const me = await requireUser(req);
  const favs = await prisma.favorite.findMany({ where: { userId: me.id, product: { status: "APPROVED" } }, orderBy: { createdAt: "desc" }, include: { product: { select: cardSelect } } });
  return ok({ items: await withRatings(favs.map((f) => f.product)) });
});

const body = z.object({ productId: z.string().min(1) });

export const POST = handler(async (req: Request) => {
  const me = await requireUser(req);
  const { productId } = await parseJson(req, body);
  await prisma.favorite.upsert({ where: { userId_productId: { userId: me.id, productId } }, update: {}, create: { userId: me.id, productId } });
  return ok({ favorited: true });
});

export const DELETE = handler(async (req: Request) => {
  const me = await requireUser(req);
  const { productId } = await parseJson(req, body);
  await prisma.favorite.deleteMany({ where: { userId: me.id, productId } });
  return ok({ favorited: false });
});
