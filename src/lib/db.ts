import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** Neon/PgBouncer: com a conexão "-pooler", o Prisma precisa de pgbouncer=true. Também dá tempo para o banco grátis acordar. */
export function runtimeDatabaseUrl(raw = process.env.DATABASE_URL ?? "") {
  if (!raw) return undefined;
  const params: string[] = [];
  if (/-pooler\./.test(raw) && !/[?&]pgbouncer=/.test(raw)) params.push("pgbouncer=true");
  if (!/[?&]connect_timeout=/.test(raw)) params.push("connect_timeout=20");
  return params.length ? raw + (raw.includes("?") ? "&" : "?") + params.join("&") : raw;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: runtimeDatabaseUrl(),
    // Dados sensíveis nunca saem do banco por acidente: só aparecem quando pedidos explicitamente (omit: { campo: false }).
    omit: { user: { cpfEncrypted: true }, product: { accountAccessEnc: true }, orderItem: { accessEnc: true } },
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
