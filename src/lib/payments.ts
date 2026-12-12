import QRCode from "qrcode";
import type { Order, Payment, PaymentStatus } from "@prisma/client";
import { prisma } from "./db";
import { env } from "./env";
import { decrypt, encrypt } from "./crypto";
import { ensureSecrets } from "./secrets";
import { ApiError } from "./api";
import * as mp from "./mercadopago";

export function paymentsConfigured() {
  return Boolean(env.mpAccessToken) || env.paymentSimulator;
}

/** Devolve o token de quem recebe o pagamento: o vendedor (se conectou o Mercado Pago) ou a plataforma. */
async function collectorToken(collector: string): Promise<string> {
  await ensureSecrets();
  if (collector === "platform") {
    if (!env.mpAccessToken) throw new ApiError(503, "Pagamentos não configurados (MP_ACCESS_TOKEN)");
    return env.mpAccessToken;
  }
  const sellerId = collector.replace(/^seller:/, "");
  const acc = await prisma.sellerPayoutAccount.findUnique({ where: { userId: sellerId } });
  if (!acc) throw new ApiError(500, "Conta de recebimento do vendedor não encontrada");
  if (acc.expiresAt && acc.expiresAt.getTime() < Date.now() + 24 * 3600 * 1000 && acc.refreshTokenEnc) {
    const t = await mp.oauthExchange({ grant_type: "refresh_token", refresh_token: decrypt(acc.refreshTokenEnc) });
    await prisma.sellerPayoutAccount.update({
      where: { id: acc.id },
      data: { accessTokenEnc: encrypt(t.access_token), refreshTokenEnc: encrypt(t.refresh_token), expiresAt: new Date(Date.now() + t.expires_in * 1000) },
    });
    return t.access_token;
  }
  return decrypt(acc.accessTokenEnc);
}

export async function createPixForOrder(order: Order, payerEmail: string): Promise<Payment> {
  const existing = await prisma.payment.findFirst({ where: { orderId: order.id, status: "PENDING" }, orderBy: { createdAt: "desc" } });
  if (existing && existing.expiresAt && existing.expiresAt > new Date()) return existing;

  const expiresAt = new Date(Date.now() + env.pixExpirationMinutes * 60 * 1000);

  if (!env.mpAccessToken) {
    if (!env.paymentSimulator) throw new ApiError(503, "Pagamentos ainda não configurados pelo administrador.");
    // MODO SIMULADOR (apenas desenvolvimento): nenhum dinheiro real é movimentado.
    const code = `SIMULADOR-MYTHORA-${order.code}-NAO-E-UM-PIX-REAL`;
    return prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "simulador",
        amountCents: order.totalCents,
        qrCode: code,
        qrCodeBase64: (await QRCode.toDataURL(code, { margin: 1, width: 320 })).split(",")[1],
        expiresAt,
      },
    });
  }

  const sellerAcc = env.mpClientId ? await prisma.sellerPayoutAccount.findUnique({ where: { userId: order.sellerId } }) : null;
  const collector = sellerAcc ? `seller:${order.sellerId}` : "platform";
  const token = await collectorToken(collector);
  const attempt = await prisma.payment.count({ where: { orderId: order.id } });
  const p = await mp.createPix(token, {
    amountCents: order.totalCents,
    description: `Pedido ${order.code} - Mythora`,
    payerEmail,
    externalReference: attempt ? `${order.id}:${attempt}` : order.id,
    expiresAt,
    applicationFeeCents: sellerAcc ? order.platformFeeCents : undefined,
  });
  const td = p.point_of_interaction?.transaction_data;
  return prisma.payment.create({
    data: {
      orderId: order.id,
      provider: "mercadopago",
      providerPaymentId: String(p.id),
      collector,
      amountCents: order.totalCents,
      status: mp.mapMpStatus(p.status),
      rawStatus: p.status,
      qrCode: td?.qr_code,
      qrCodeBase64: td?.qr_code_base64,
      ticketUrl: td?.ticket_url,
      expiresAt,
      lastSyncedAt: new Date(),
    },
  });
}

/** Aplica um novo status ao pagamento e ao pedido, de forma idempotente. */
export async function applyPaymentStatus(paymentId: string, status: PaymentStatus, rawStatus?: string, refundedCents?: number) {
  return prisma.$transaction(async (tx) => {
    const pay = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: { include: { items: true } } } });
    if (pay.status === status && (refundedCents == null || refundedCents === pay.refundedCents)) return pay;
    await tx.payment.update({
      where: { id: pay.id },
      data: { status, rawStatus, lastSyncedAt: new Date(), ...(refundedCents != null ? { refundedCents } : {}) },
    });
    const order = pay.order;
    if (status === "APPROVED" && order.status === "PENDING_PAYMENT") {
      await tx.order.update({ where: { id: order.id }, data: { status: "PAID", paidAt: new Date() } });
      for (const it of order.items) {
        await tx.product.updateMany({ where: { id: it.productId, stock: { gte: it.quantity } }, data: { stock: { decrement: it.quantity } } });
      }
    } else if (status === "REFUNDED" && !["REFUNDED", "CANCELLED"].includes(order.status)) {
      await tx.order.update({ where: { id: order.id }, data: { status: "REFUNDED" } });
    } else if ((status === "CANCELLED" || status === "REJECTED") && order.status === "PENDING_PAYMENT") {
      await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
    } else if (status === "EXPIRED" && order.status === "PENDING_PAYMENT") {
      await tx.order.update({ where: { id: order.id }, data: { status: "EXPIRED" } });
    }
    return pay;
  });
}

/** Consulta o provedor e atualiza (usado pelo webhook e pela verificação automática na tela do Pix). */
export async function syncPayment(payment: Payment) {
  if (payment.status !== "PENDING") return payment.status;
  if (payment.provider === "simulador") {
    if (payment.expiresAt && payment.expiresAt < new Date()) {
      await applyPaymentStatus(payment.id, "EXPIRED", "expired");
      return "EXPIRED";
    }
    return payment.status;
  }
  if (!payment.providerPaymentId) return payment.status;
  if (payment.lastSyncedAt && Date.now() - payment.lastSyncedAt.getTime() < 4000) return payment.status;
  const token = await collectorToken(payment.collector);
  const p = await mp.getPayment(token, payment.providerPaymentId);
  let status: PaymentStatus = mp.mapMpStatus(p.status);
  if (status === "PENDING" && payment.expiresAt && payment.expiresAt.getTime() < Date.now() - 5 * 60 * 1000) status = "EXPIRED";
  await applyPaymentStatus(payment.id, status, p.status, p.transaction_amount_refunded ? Math.round(p.transaction_amount_refunded * 100) : undefined);
  if (status === "PENDING") await prisma.payment.update({ where: { id: payment.id }, data: { lastSyncedAt: new Date() } });
  return status;
}

export async function handleWebhookPaymentId(providerPaymentId: string) {
  let payment = await prisma.payment.findUnique({ where: { providerPaymentId } });
  if (!payment) return false;
  // Força a consulta (ignora o intervalo mínimo) — nunca confiamos no corpo do webhook, só na API.
  payment = await prisma.payment.update({ where: { id: payment.id }, data: { lastSyncedAt: null } });
  const token = await collectorToken(payment.collector);
  const p = await mp.getPayment(token, providerPaymentId);
  await applyPaymentStatus(payment.id, mp.mapMpStatus(p.status), p.status, p.transaction_amount_refunded ? Math.round(p.transaction_amount_refunded * 100) : undefined);
  return true;
}

export async function refund(payment: Payment) {
  if (payment.status !== "APPROVED") throw new ApiError(409, "Só é possível reembolsar pagamentos aprovados");
  if (payment.provider === "simulador") {
    await applyPaymentStatus(payment.id, "REFUNDED", "refunded", payment.amountCents);
    return;
  }
  const token = await collectorToken(payment.collector);
  await mp.refundPayment(token, payment.providerPaymentId!);
  await applyPaymentStatus(payment.id, "REFUNDED", "refunded", payment.amountCents);
}

export function feeFor(totalCents: number) {
  const fee = Math.round((totalCents * env.platformFeePercent) / 100);
  return { fee, net: totalCents - fee };
}
