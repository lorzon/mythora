import { randomInt } from "node:crypto";
import { prisma } from "./db";
import { ApiError } from "./api";
import { createPixForOrder, feeFor, syncPayment } from "./payments";

const genCode = () => `MY${randomInt(100000, 999999)}${String.fromCharCode(65 + randomInt(0, 26))}`;

/** Converte o carrinho em pedidos (um por vendedor, pois cada vendedor recebe separadamente) e gera o Pix. */
export async function checkoutCart(user: { id: string; email: string }) {
  const items = await prisma.cartItem.findMany({ where: { userId: user.id }, include: { product: { omit: { accountAccessEnc: false } } } });
  if (!items.length) throw new ApiError(400, "Seu carrinho está vazio");
  for (const i of items) {
    if (i.product.status !== "APPROVED") throw new ApiError(409, `"${i.product.title}" não está mais disponível`);
    if (i.product.stock < i.quantity) throw new ApiError(409, `Estoque insuficiente para "${i.product.title}"`);
    if (i.product.accountAccessEnc && i.quantity > 1) throw new ApiError(400, `"${i.product.title}" é uma conta única: quantidade máxima 1`);
    if (i.product.sellerId === user.id) throw new ApiError(400, "Você não pode comprar o próprio produto");
  }
  const bySeller = new Map<string, typeof items>();
  for (const i of items) bySeller.set(i.product.sellerId, [...(bySeller.get(i.product.sellerId) ?? []), i]);

  const orders = [];
  for (const [sellerId, group] of bySeller) {
    const total = group.reduce((s, i) => s + i.product.priceCents * i.quantity, 0);
    const { fee, net } = feeFor(total);
    const order = await prisma.order.create({
      data: {
        code: genCode(),
        totalCents: total,
        platformFeeCents: fee,
        sellerNetCents: net,
        buyerId: user.id,
        sellerId,
        items: { create: group.map((i) => ({ productId: i.productId, title: i.product.title, unitCents: i.product.priceCents, quantity: i.quantity, accessEnc: i.product.accountAccessEnc })) },
      },
    });
    orders.push(order);
  }
  await prisma.cartItem.deleteMany({ where: { userId: user.id } });
  // Gera o Pix do primeiro pedido imediatamente; os demais são gerados ao abrir cada pedido.
  await createPixForOrder(orders[0], user.email);
  return orders;
}

async function loadOrderForViewer(id: string, viewer: { id: string; role: string }, opts: { sync?: boolean } = {}) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { omit: { accessEnc: false }, include: { product: { select: { slug: true, images: true } } } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      seller: { select: { id: true, name: true } },
      buyer: { select: { id: true, name: true } },
      review: true,
    },
  });
  if (!order) throw new ApiError(404, "Pedido não encontrado");
  const isStaff = viewer.role === "ADMIN" || viewer.role === "OWNER";
  if (order.buyerId !== viewer.id && order.sellerId !== viewer.id && !isStaff) throw new ApiError(404, "Pedido não encontrado");
  if (opts.sync && order.status === "PENDING_PAYMENT" && order.payments[0]) {
    try {
      await syncPayment(order.payments[0]);
    } catch (e) {
      console.error("[sync]", e);
    }
    return prisma.order.findUniqueOrThrow({
      where: { id },
      include: {
        items: { omit: { accessEnc: false }, include: { product: { select: { slug: true, images: true } } } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        seller: { select: { id: true, name: true } },
        buyer: { select: { id: true, name: true } },
        review: true,
      },
    });
  }
  return order;
}

/** Pedido visto por comprador/vendedor/admin. O login/senha nunca vai junto: só um aviso "hasAccess". */
export async function orderForViewer(id: string, viewer: { id: string; role: string }, opts: { sync?: boolean } = {}) {
  const o = await loadOrderForViewer(id, viewer, opts);
  return { ...o, items: o.items.map(({ accessEnc, ...i }) => ({ ...i, hasAccess: Boolean(accessEnc) })) };
}

/** Remove dados que o comprador não deve ver (ex.: taxa da plataforma). */
export function publicOrder<T extends { platformFeeCents: number; sellerNetCents: number }>(o: T, viewerIsSellerOrStaff: boolean) {
  if (viewerIsSellerOrStaff) return o;
  const { platformFeeCents: _f, sellerNetCents: _n, ...rest } = o;
  return rest;
}
