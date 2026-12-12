import { prisma } from "@/lib/db";
import { handler, ok, requireUser } from "@/lib/api";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";

export const GET = handler(async (req: Request) => {
  const me = await requireUser(req, "SELLER");
  const acc = await prisma.sellerPayoutAccount.findUnique({ where: { userId: me.id }, select: { provider: true, providerUserId: true, createdAt: true, expiresAt: true } });
  return ok({ account: acc, oauthAvailable: Boolean(env.mpClientId && env.mpClientSecret) });
});

export const DELETE = handler(async (req: Request) => {
  const me = await requireUser(req, "SELLER");
  await prisma.sellerPayoutAccount.deleteMany({ where: { userId: me.id } });
  await audit(me.id, "payout.disconnect", me.id);
  return ok({ ok: true });
});
