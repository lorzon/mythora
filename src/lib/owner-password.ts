import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { env } from "./env";
import { emailEnabled, esc, layout, sendEmail } from "./email";

// Sem caracteres confusos (0/O, 1/l/I).
const UP = "ABCDEFGHJKMNPQRSTUVWXYZ";
const LO = "abcdefghjkmnpqrstuvwxyz";
const DG = "23456789";

/** Gera uma senha forte e fácil de digitar, ex.: "Kq7m-Xa3P-9tRw-Hb2e" (≈ 95 bits). */
export function generatePassword() {
  const all = UP + LO + DG;
  for (;;) {
    const chars = Array.from({ length: 16 }, () => all[randomInt(all.length)]);
    const s = chars.join("");
    if (/[A-Z]/.test(s) && /[a-z]/.test(s) && /[2-9]/.test(s)) return s.match(/.{4}/g)!.join("-");
  }
}

const sameMonth = (a: Date, b: Date) => a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();

export type RotationResult = { rotated: boolean; reason: string };

/**
 * Troca a senha do proprietário por uma nova senha aleatória e envia por e-mail.
 * - Automático: uma vez por mês (quando ainda não houve troca no mês atual).
 * - O e-mail é enviado ANTES de gravar a nova senha: se o envio falhar, a senha antiga continua valendo.
 * - Todas as sessões do proprietário são encerradas (precisa entrar com a senha nova).
 */
export async function rotateOwnerPassword(opts: { force?: boolean; reason?: string } = {}): Promise<RotationResult> {
  if (!emailEnabled()) return { rotated: false, reason: "RESEND_API_KEY não configurada" };
  const owner = await prisma.user.findFirst({ where: { role: "OWNER" }, orderBy: { createdAt: "asc" } });
  if (!owner) return { rotated: false, reason: "proprietário não encontrado" };
  const now = new Date();
  const prev = owner.passwordRotatedAt;
  if (!opts.force && prev && sameMonth(prev, now)) return { rotated: false, reason: "já trocada este mês" };

  // "Trava": só um processo faz a troca, mesmo com várias instâncias rodando.
  const claim = await prisma.user.updateMany({ where: { id: owner.id, passwordRotatedAt: prev }, data: { passwordRotatedAt: now } });
  if (claim.count !== 1) return { rotated: false, reason: "outra instância já está trocando" };

  const password = generatePassword();
  const hash = await bcrypt.hash(password, 12);
  const month = now.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
  const loginUrl = `${env.appUrl}/entrar`;
  try {
    await sendEmail({
      to: owner.email,
      subject: `Sua nova senha do Mythora (${month})`,
      text: `Olá, ${owner.name}!\n\nSua nova senha de proprietário é: ${password}\n\nE-mail de login: ${owner.email}\nEntrar: ${loginUrl}\n\nA senha anterior deixou de funcionar. Uma nova senha será enviada automaticamente no início de cada mês.`,
      html: layout(
        "Sua nova senha de proprietário",
        `<p>Olá, ${esc(owner.name)}! Esta é a sua senha de ${esc(month)}:</p>
<div style="font-family:monospace;font-size:24px;letter-spacing:1px;background:#0b0a1a;border:1px solid #f5c451;border-radius:10px;padding:14px;text-align:center;color:#f5c451">${esc(password)}</div>
<p style="margin-top:16px">E-mail de login: <b>${esc(owner.email)}</b></p>
<p><a href="${esc(loginUrl)}" style="display:inline-block;background:#7c5cff;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px">Entrar no Mythora</a></p>
<p style="color:#b9b5e6;font-size:13px">A senha anterior deixou de funcionar. Uma nova senha chega automaticamente no início de cada mês.</p>`,
      ),
    });
  } catch (e) {
    await prisma.user.update({ where: { id: owner.id }, data: { passwordRotatedAt: prev } });
    console.error("[senha] e-mail não enviado, senha mantida:", e);
    return { rotated: false, reason: e instanceof Error ? e.message : "falha no envio" };
  }
  await prisma.user.update({ where: { id: owner.id }, data: { passwordHash: hash, tokenVersion: { increment: 1 } } });
  await prisma.auditLog.create({ data: { actorId: null, action: "owner.password_rotated", target: owner.id, meta: { reason: opts.reason ?? "monthly" } } }).catch(() => {});
  console.log(`[senha] Nova senha do proprietário enviada para ${owner.email}`);
  return { rotated: true, reason: opts.reason ?? "monthly" };
}

let timer: NodeJS.Timeout | undefined;
/** Verifica a cada hora (e logo ao iniciar) se é hora de trocar a senha do mês. */
export function startOwnerPasswordScheduler() {
  if (timer) return;
  const tick = () => rotateOwnerPassword().catch((e) => console.error("[senha]", e));
  setTimeout(tick, 15_000);
  timer = setInterval(tick, 60 * 60 * 1000);
  timer.unref?.();
}
