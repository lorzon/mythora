import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/mercadopago";
import { handleWebhookPaymentId } from "@/lib/payments";
import { env } from "@/lib/env";

/** Webhook do Mercado Pago. Valida a assinatura e confirma o status consultando a API (nunca confia no corpo). */
export async function POST(req: Request) {
  const url = new URL(req.url);
  let body: { type?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = await req.json();
  } catch {}
  const dataId = url.searchParams.get("data.id") ?? (body.data?.id != null ? String(body.data.id) : null);
  const type = url.searchParams.get("type") ?? body.type;

  if (env.mpWebhookSecret) {
    const valid = verifyWebhookSignature({ xSignature: req.headers.get("x-signature"), xRequestId: req.headers.get("x-request-id"), dataId });
    if (!valid) return NextResponse.json({ error: "assinatura inválida" }, { status: 401 });
  }
  if (type === "payment" && dataId) {
    try {
      await handleWebhookPaymentId(dataId);
    } catch (e) {
      console.error("[webhook]", e);
      return NextResponse.json({ error: "erro ao processar" }, { status: 500 });
    }
  }
  return NextResponse.json({ received: true });
}
