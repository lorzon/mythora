import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import { env } from "./env";
import { ApiError } from "./api";

const MP_API = "https://api.mercadopago.com";

export type MpPayment = {
  id: number;
  status: string; // pending | approved | authorized | in_process | in_mediation | rejected | cancelled | refunded | charged_back
  status_detail?: string;
  transaction_amount: number;
  external_reference?: string;
  date_of_expiration?: string;
  point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string; ticket_url?: string } };
  transaction_amount_refunded?: number;
};

async function mpFetch<T>(token: string, path: string, init?: RequestInit & { idempotencyKey?: string }): Promise<T> {
  const res = await fetch(`${MP_API}${path}`, {
    ...init,
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
  });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    console.error("[mercadopago]", res.status, path, body);
    throw new ApiError(502, "O provedor de pagamento recusou a operação. Tente novamente.", { status: res.status });
  }
  return body as T;
}

export function createPix(
  token: string,
  args: { amountCents: number; description: string; payerEmail: string; externalReference: string; expiresAt: Date; applicationFeeCents?: number },
) {
  const body: Record<string, unknown> = {
    transaction_amount: args.amountCents / 100,
    description: args.description.slice(0, 250),
    payment_method_id: "pix",
    payer: { email: args.payerEmail },
    external_reference: args.externalReference,
    date_of_expiration: args.expiresAt.toISOString().replace("Z", "-00:00"),
  };
  if (env.appUrl.startsWith("https://")) body.notification_url = `${env.appUrl}/api/payments/webhook`;
  if (args.applicationFeeCents && args.applicationFeeCents > 0) body.application_fee = args.applicationFeeCents / 100;
  return mpFetch<MpPayment>(token, "/v1/payments", { method: "POST", body: JSON.stringify(body), idempotencyKey: `pix-${args.externalReference}` });
}

export function getPayment(token: string, id: string) {
  return mpFetch<MpPayment>(token, `/v1/payments/${encodeURIComponent(id)}`);
}

export function refundPayment(token: string, id: string, amountCents?: number) {
  return mpFetch<{ id: number; status: string; amount: number }>(token, `/v1/payments/${encodeURIComponent(id)}/refunds`, {
    method: "POST",
    body: JSON.stringify(amountCents ? { amount: amountCents / 100 } : {}),
    idempotencyKey: randomUUID(),
  });
}

/**
 * Valida a assinatura x-signature enviada pelo Mercado Pago.
 * Manifesto: id:{data.id};request-id:{x-request-id};ts:{ts};  — HMAC-SHA256 com a "assinatura secreta" do webhook.
 */
export function verifyWebhookSignature(opts: { xSignature: string | null; xRequestId: string | null; dataId: string | null }) {
  const secret = env.mpWebhookSecret;
  if (!secret || !opts.xSignature) return false;
  const parts = Object.fromEntries(
    opts.xSignature.split(",").map((p) => {
      const [k, v] = p.split("=").map((s) => s.trim());
      return [k, v];
    }),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;
  let manifest = "";
  if (opts.dataId) manifest += `id:${/^[a-z0-9]+$/i.test(opts.dataId) ? opts.dataId.toLowerCase() : opts.dataId};`;
  if (opts.xRequestId) manifest += `request-id:${opts.xRequestId};`;
  manifest += `ts:${ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(v1));
  } catch {
    return false;
  }
}

/** OAuth do Mercado Pago para vendedores receberem direto (modelo marketplace). */
export function oauthAuthorizeUrl(state: string) {
  const u = new URL("https://auth.mercadopago.com.br/authorization");
  u.searchParams.set("client_id", env.mpClientId);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("platform_id", "mp");
  u.searchParams.set("state", state);
  u.searchParams.set("redirect_uri", `${env.appUrl}/api/seller/payout/callback`);
  return u.toString();
}

export type MpOAuthToken = { access_token: string; refresh_token: string; public_key: string; user_id: number; expires_in: number };

export async function oauthExchange(params: Record<string, string>) {
  const res = await fetch(`${MP_API}/oauth/token`, {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: env.mpClientId, client_secret: env.mpClientSecret, ...params }),
  });
  if (!res.ok) {
    console.error("[mercadopago oauth]", res.status, await res.text());
    throw new ApiError(502, "Não foi possível conectar a conta do Mercado Pago");
  }
  return (await res.json()) as MpOAuthToken;
}

export function mapMpStatus(s: string): "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | "REFUNDED" {
  switch (s) {
    case "approved":
    case "authorized":
      return "APPROVED";
    case "rejected":
      return "REJECTED";
    case "cancelled":
      return "CANCELLED";
    case "refunded":
    case "charged_back":
      return "REFUNDED";
    default:
      return "PENDING";
  }
}
