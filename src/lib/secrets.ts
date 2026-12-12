import { randomBytes } from "node:crypto";
import { prisma } from "./db";

const NAMES = ["AUTH_SECRET", "ENCRYPTION_KEY"] as const;
let ready: Promise<void> | null = null;

/**
 * Garante AUTH_SECRET e ENCRYPTION_KEY. Se não estiverem nas variáveis de ambiente,
 * são criados uma única vez (aleatórios) e guardados no banco — assim a pessoa não precisa gerar nada.
 * Definir as variáveis na hospedagem continua tendo prioridade (mais seguro).
 */
export function ensureSecrets() {
  if (NAMES.every((n) => process.env[n])) return Promise.resolve();
  ready ??= (async () => {
    for (const name of NAMES) {
      if (process.env[name]) continue;
      const key = `secret:${name}`;
      let row = await prisma.setting.findUnique({ where: { key } });
      if (!row) {
        try {
          row = await prisma.setting.create({ data: { key, value: { v: randomBytes(32).toString("base64") } } });
        } catch {
          row = await prisma.setting.findUniqueOrThrow({ where: { key } }); // outra instância criou primeiro
        }
      }
      process.env[name] = (row.value as { v: string }).v;
    }
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}
