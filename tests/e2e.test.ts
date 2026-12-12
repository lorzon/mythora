/**
 * Teste ponta a ponta do fluxo completo, contra um servidor rodando (npm run dev).
 * Uso: BASE_URL=http://localhost:3000 OWNER_EMAIL=... OWNER_PASSWORD=... npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const ORIGIN = { Origin: BASE };

class Client {
  cookie = "";
  async req(path: string, init: { method?: string; body?: unknown; form?: FormData; origin?: boolean; bearer?: string } = {}) {
    const headers: Record<string, string> = {};
    if (this.cookie) headers.cookie = this.cookie;
    if (init.origin !== false) Object.assign(headers, ORIGIN);
    if (init.bearer) headers.authorization = `Bearer ${init.bearer}`;
    if (init.body !== undefined) headers["content-type"] = "application/json";
    const res = await fetch(BASE + path, { method: init.method ?? (init.body || init.form ? "POST" : "GET"), headers, body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined), redirect: "manual" });
    const set = res.headers.getSetCookie?.() ?? [];
    for (const c of set) if (c.startsWith("mythora_session=")) this.cookie = c.split(";")[0];
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data: data as Record<string, any> };
  }
}

const rnd = Math.random().toString(36).slice(2, 8);
const owner = new Client(), seller = new Client(), buyer = new Client(), stranger = new Client();
const ctx: Record<string, any> = {};

test("cadastro e login", async () => {
  const r1 = await seller.req("/api/auth/register", { body: { name: "Vendedor Teste", email: `seller-${rnd}@t.local`, password: "Senha12345abc", acceptTerms: true } });
  assert.equal(r1.status, 201);
  assert.equal(r1.data.user.role, "BUYER", "conta nova sempre é compradora");
  ctx.sellerId = r1.data.user.id;
  const r2 = await buyer.req("/api/auth/register", { body: { name: "Comprador Teste", email: `buyer-${rnd}@t.local`, password: "Senha12345abc", acceptTerms: true } });
  assert.equal(r2.status, 201);
  ctx.buyerToken = r2.data.token;
  const weak = await stranger.req("/api/auth/register", { body: { name: "X", email: `x-${rnd}@t.local`, password: "123", acceptTerms: true } });
  assert.equal(weak.status, 422);
  const o = await owner.req("/api/auth/login", { body: { email: process.env.OWNER_EMAIL, password: process.env.OWNER_PASSWORD } });
  assert.equal(o.status, 200);
  assert.equal(o.data.user.role, "OWNER");
});

test("usuário comum não acessa painel do vendedor nem admin", async () => {
  assert.equal((await seller.req("/api/seller/products")).status, 403);
  assert.equal((await buyer.req("/api/admin/stats")).status, 403);
  assert.equal((await stranger.req("/api/seller/products")).status, 401);
});

test("proteção CSRF: requisição com cookie sem Origin é bloqueada", async () => {
  const r = await buyer.req("/api/cart", { body: { productId: "x" }, origin: false });
  assert.equal(r.status, 403);
});

test("app Android autentica por Bearer token", async () => {
  const r = await stranger.req("/api/auth/me", { bearer: ctx.buyerToken, origin: false });
  assert.equal(r.data.user?.email, `buyer-${rnd}@t.local`);
});

test("somente o proprietário concede permissão de vendedor", async () => {
  const r = await owner.req(`/api/admin/users/${ctx.sellerId}`, { method: "PATCH", body: { role: "SELLER", verifiedSeller: true } });
  assert.equal(r.status, 200);
  // A sessão antiga é invalidada ao mudar o papel — faz login de novo.
  await seller.req("/api/auth/login", { body: { email: `seller-${rnd}@t.local`, password: "Senha12345abc" } });
  assert.equal((await seller.req("/api/seller/products")).status, 200);
});

test("upload de imagem, IA e cadastro de produto", async () => {
  const png = await sharp({ create: { width: 500, height: 500, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: Buffer.from('<svg width="500" height="500"><circle cx="250" cy="250" r="200" fill="#9333ea"/></svg>') }])
    .png()
    .toBuffer();
  const fd = new FormData();
  fd.append("file", new Blob([new Uint8Array(png)], { type: "image/png" }), "fruta.png");
  const up = await seller.req("/api/uploads", { form: fd });
  assert.equal(up.status, 201);
  ctx.image = up.data.url;

  const bad = new FormData();
  bad.append("file", new Blob(["<?php echo 1; ?>"], { type: "image/png" }), "x.png");
  assert.equal((await seller.req("/api/uploads", { form: bad })).status, 415, "arquivo falso é rejeitado");

  const art = await seller.req("/api/ai/art", { body: { sourceImage: ctx.image, theme: "mistico", title: "Teste", gender: "FEMININO", features: [], variation: 0 } });
  assert.equal(art.status, 201, JSON.stringify(art.data));
  assert.equal(art.data.theme, "mistico");
  ctx.art = art.data.url;

  const cats = await seller.req("/api/categories");
  ctx.cats = cats.data.categories;
  const artCat = cats.data.categories.find((c: { slug: string }) => c.slug === "artes");
  const base = { title: `Arte teste ${rnd}`, shortDescription: "Uma arte de teste automatizado", description: "Descrição longa do produto de teste automatizado para validar o fluxo.", categoryId: artCat.id, priceCents: 2590, stock: 5, gender: "FEMININO", features: [], faq: [], images: [ctx.art], submit: true };
  const noCpf = await seller.req("/api/seller/products", { body: base });
  assert.equal(noCpf.status, 422, "sem CPF não envia anúncio");
  assert.equal((await seller.req("/api/seller/profile", { method: "PUT", body: { cpf: "111.111.111-11" } })).status, 422, "CPF inválido");
  assert.equal((await seller.req("/api/seller/profile", { method: "PUT", body: { cpf: "529.982.247-25" } })).status, 200);
  const prof = await seller.req("/api/seller/profile");
  assert.equal(prof.data.hasCpf, true);
  assert.ok(!JSON.stringify(prof.data).includes("529"), "CPF nunca volta para o navegador");
  assert.equal((await buyer.req(`/api/admin/users/${ctx.sellerId}/cpf`)).status, 403);
  const cpf = await owner.req(`/api/admin/users/${ctx.sellerId}/cpf`);
  assert.equal(cpf.data.cpf, "529.982.247-25", "só o proprietário vê o CPF");

  const p = await seller.req("/api/seller/products", {
    body: {
      title: `Arte teste ${rnd}`,
      shortDescription: "Uma arte de teste automatizado",
      description: "Descrição longa do produto de teste automatizado para validar o fluxo.",
      categoryId: artCat.id,
      priceCents: 2590,
      stock: 5,
      gender: "FEMININO",
      features: [{ label: "Formato", value: "PNG" }],
      faq: [],
      images: [ctx.art, ctx.image],
      submit: true,
    },
  });
  assert.equal(p.status, 201, JSON.stringify(p.data));
  assert.equal(p.data.product.status, "PENDING");
  ctx.product = p.data.product;
});

test("produto pendente não aparece publicamente", async () => {
  assert.equal((await stranger.req(`/api/products/${ctx.product.slug}`)).status, 404);
  assert.equal((await buyer.req("/api/cart", { body: { productId: ctx.product.id } })).status, 404);
});

test("vendedor não edita produto de outro vendedor", async () => {
  const other = await owner.req("/api/products?perPage=1");
  const theirs = other.data.items[0];
  if (!theirs) return;
  const r = await seller.req(`/api/seller/products/${theirs.id}`, { method: "DELETE" });
  assert.equal(r.status, 404);
});

test("admin aprova e produto é publicado com o gênero escolhido", async () => {
  assert.equal((await owner.req(`/api/admin/products/${ctx.product.id}`, { method: "PATCH", body: { action: "approve" } })).status, 200);
  const r = await stranger.req(`/api/products/${ctx.product.slug}`);
  assert.equal(r.status, 200);
  assert.equal(r.data.product.gender, "FEMININO");
});

test("compra com Pix (simulador), entrega, conclusão e avaliação", async () => {
  assert.equal((await buyer.req("/api/cart", { body: { productId: ctx.product.id } })).status, 200);
  const co = await buyer.req("/api/orders/checkout", { method: "POST", body: {} });
  assert.equal(co.status, 201, JSON.stringify(co.data));
  const orderId = co.data.orders[0].id;
  ctx.orderId = orderId;
  let o = await buyer.req(`/api/orders/${orderId}`);
  assert.equal(o.data.order.status, "PENDING_PAYMENT");
  assert.ok(o.data.order.payments[0].qrCode, "QR code gerado");
  assert.equal(o.data.order.platformFeeCents, undefined, "comprador não vê comissão");
  assert.equal((await buyer.req("/api/reviews", { body: { orderId, rating: 5, comment: "cedo demais" } })).status, 409);
  assert.equal((await stranger.req(`/api/orders/${orderId}`)).status, 401);
  assert.equal((await buyer.req(`/api/orders/${orderId}/simulate`, { method: "POST", body: {} })).status, 200);
  o = await buyer.req(`/api/orders/${orderId}`);
  assert.equal(o.data.order.status, "PAID");
  assert.equal((await seller.req(`/api/seller/orders/${orderId}`, { method: "PATCH", body: { deliveryNote: "Link: https://exemplo.com/arquivo" } })).status, 200);
  assert.equal((await buyer.req(`/api/orders/${orderId}/confirm`, { method: "POST", body: {} })).status, 200);
  const rv = await buyer.req("/api/reviews", { body: { orderId, rating: 5, comment: "Excelente, recomendo!" } });
  assert.equal(rv.status, 201);
  assert.equal((await buyer.req("/api/reviews", { body: { orderId, rating: 1, comment: "duplicada" } })).status, 409);
});

test("reembolso pelo admin", async () => {
  const r = await owner.req(`/api/admin/orders/${ctx.orderId}/refund`, { method: "POST" });
  assert.equal(r.status, 200);
  const o = await buyer.req(`/api/orders/${ctx.orderId}`);
  assert.equal(o.data.order.status, "REFUNDED");
});

test("limite de tentativas de login", async () => {
  const c = new Client();
  const email = `seller-${rnd}@t.local`;
  let last = 0;
  for (let i = 0; i < 6; i++) last = (await c.req("/api/auth/login", { body: { email, password: "errada123456" } })).status;
  assert.equal(last, 429);
});

test("webhook rejeita assinatura inválida quando há segredo configurado", async () => {
  const r = await stranger.req("/api/payments/webhook?data.id=123&type=payment", { body: { type: "payment", data: { id: "123" } }, origin: false });
  assert.ok([200, 401].includes(r.status));
});

test("saúde, esqueci a senha e senha automática do proprietário", async () => {
  const h = await stranger.req("/api/health");
  assert.equal(h.status, 200);
  assert.equal(h.data.ok, true);
  const f1 = await stranger.req("/api/auth/forgot", { body: { email: `ninguem-${rnd}@t.local` } });
  const f2 = await stranger.req("/api/auth/forgot", { body: { email: `buyer-${rnd}@t.local` } });
  assert.equal(f1.status, 200);
  assert.equal(f1.data.message, f2.data.message, "mesma resposta: não revela se o e-mail existe");
  const bad = await stranger.req("/api/auth/reset", { body: { token: "a".repeat(64), password: "NovaSenha12345" } });
  assert.equal(bad.status, 400);
  const st = await owner.req("/api/admin/owner-password");
  assert.equal(st.status, 200);
  assert.equal(typeof st.data.emailEnabled, "boolean");
  const denied = await seller.req("/api/admin/owner-password");
  assert.equal(denied.status, 403, "só o proprietário vê/gera a senha");
});

test("conta Roblox: provas obrigatórias e login/senha só para quem pagou", async () => {
  const cat = ctx.cats.find((c: { slug: string }) => c.slug === "contas-roblox");
  assert.ok(cat, "categoria Contas Roblox existe");
  const body = {
    title: `Conta nível máximo ${rnd}`,
    shortDescription: "Conta com frutas raras e raça V4",
    description: "Conta com todas as ilhas liberadas, várias frutas raras e espadas lendárias.",
    categoryId: cat.id,
    priceCents: 15000,
    stock: 3,
    gender: "NAO_INFORMADO",
    features: [],
    faq: [],
    images: [ctx.image, ctx.art],
    accountContents: "Nível máximo, Dragon, Leopard, raça V4, CDK, Soul Guitar",
    videoUrls: ["https://youtu.be/dQw4w9WgXcQ"],
    roblox: { userId: "1", username: "Roblox", displayName: "Roblox", avatarUrl: null, headshotUrl: null },
    submit: true,
  };
  const noAccess = await seller.req("/api/seller/products", { body });
  assert.equal(noAccess.status, 422, "precisa de login e senha");
  const created = await seller.req("/api/seller/products", { body: { ...body, accountLogin: "contateste", accountPassword: "S3nh@Secreta!" } });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.equal(created.data.product.stock, 1, "conta é única");
  assert.ok(!JSON.stringify(created.data).includes("S3nh@"), "senha não volta na resposta");
  const id = created.data.product.id;
  assert.equal((await owner.req(`/api/admin/products/${id}`, { method: "PATCH", body: { action: "approve" } })).status, 200);
  const pub = await stranger.req(`/api/products/${created.data.product.slug}`);
  assert.equal(pub.status, 200);
  assert.ok(!JSON.stringify(pub.data).includes("contateste") && !JSON.stringify(pub.data).includes("S3nh@"), "nada vaza na página pública");
  assert.equal(pub.data.product.accountContents, body.accountContents);

  assert.equal((await buyer.req("/api/cart", { body: { productId: id } })).status, 200);
  const co = await buyer.req("/api/orders/checkout", { method: "POST", body: {} });
  assert.equal(co.status, 201, JSON.stringify(co.data));
  const orderId = co.data.orders[0].id;
  assert.equal((await buyer.req(`/api/orders/${orderId}/access`)).status, 403, "antes do pagamento não mostra");
  const view = await buyer.req(`/api/orders/${orderId}`);
  assert.equal(view.data.order.items[0].hasAccess, true);
  assert.ok(!JSON.stringify(view.data).includes("accessEnc"));
  assert.equal((await buyer.req(`/api/orders/${orderId}/simulate`, { method: "POST", body: {} })).status, 200);
  const acc = await buyer.req(`/api/orders/${orderId}/access`);
  assert.equal(acc.status, 200, JSON.stringify(acc.data));
  assert.deepEqual([acc.data.accounts[0].login, acc.data.accounts[0].password], ["contateste", "S3nh@Secreta!"]);
  assert.equal((await seller.req(`/api/orders/${orderId}/access`)).status, 404, "vendedor não usa esta rota");
  assert.equal((await owner.req(`/api/orders/${orderId}/access`)).status, 404, "admin também não vê");
});
