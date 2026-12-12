import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { clientIp } from "./api";

export async function audit(actorId: string | null, action: string, target?: string, meta?: Prisma.InputJsonValue) {
  try {
    await prisma.auditLog.create({ data: { actorId, action, target, meta, ip: await clientIp() } });
  } catch (e) {
    console.error("[audit]", e);
  }
}
