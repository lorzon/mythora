import { env } from "./env";

export type Email = { to: string; subject: string; html: string; text: string };

/** Envia e-mail pelo Resend (https://resend.com). Lança erro se não configurado ou se o envio falhar. */
export async function sendEmail(m: Email) {
  if (!env.resendKey) throw new Error("RESEND_API_KEY não configurada — e-mails desativados");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [m.to], subject: m.subject, html: m.html, text: m.text }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Falha ao enviar e-mail (${res.status}): ${body.slice(0, 300)}`);
  }
  return (await res.json()) as { id: string };
}

export function emailEnabled() {
  return Boolean(env.resendKey);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Layout simples e escuro, compatível com Gmail. */
export function layout(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#0b0a1a;font-family:Arial,sans-serif;color:#e9e7ff">
<div style="max-width:520px;margin:0 auto;padding:32px 24px">
<div style="font-size:22px;font-weight:bold;color:#f5c451;margin-bottom:24px">Mythora</div>
<div style="background:#16143a;border:1px solid #2c2766;border-radius:14px;padding:24px">
<h1 style="font-size:18px;margin:0 0 16px">${esc(title)}</h1>${bodyHtml}</div>
<p style="font-size:12px;color:#8a86b8;margin-top:20px">Mensagem automática. Nunca compartilhe sua senha com ninguém.</p>
</div></body></html>`;
}
export { esc };
