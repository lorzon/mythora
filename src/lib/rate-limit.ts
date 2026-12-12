import { prisma } from "./db";
import { ApiError } from "./api";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;

/** Bloqueia após 5 tentativas de login erradas em 15 minutos (por e-mail e por IP). */
export async function assertLoginAllowed(keys: string[]) {
  const since = new Date(Date.now() - WINDOW_MS);
  for (const key of keys) {
    const fails = await prisma.loginAttempt.count({ where: { key, success: false, createdAt: { gte: since } } });
    if (fails >= MAX_FAILS * (key.startsWith("ip:") ? 4 : 1))
      throw new ApiError(429, "Muitas tentativas. Aguarde 15 minutos e tente novamente.");
  }
}

export async function recordLogin(keys: string[], success: boolean) {
  await prisma.loginAttempt.createMany({ data: keys.map((key) => ({ key, success })) });
  if (success) {
    await prisma.loginAttempt.deleteMany({ where: { key: { in: keys.filter((k) => k.startsWith("email:")) }, success: false } });
  }
}

/** Limite simples em memória para rotas caras (IA, cadastro, uploads). */
const buckets = new Map<string, { count: number; reset: number }>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  b.count++;
  if (b.count > max) throw new ApiError(429, "Muitas requisições. Aguarde um pouco e tente novamente.");
}
