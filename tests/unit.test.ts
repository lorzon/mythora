import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import sharp from "sharp";

process.env.ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
process.env.MP_WEBHOOK_SECRET = "segredo-teste";

test("criptografia AES-GCM ida e volta", async () => {
  const { encrypt, decrypt } = await import("../src/lib/crypto");
  const enc = encrypt("APP_USR-token-secreto");
  assert.notEqual(enc, "APP_USR-token-secreto");
  assert.equal(decrypt(enc), "APP_USR-token-secreto");
});

test("assinatura do webhook do Mercado Pago", async () => {
  const { verifyWebhookSignature } = await import("../src/lib/mercadopago");
  const ts = "1704908010";
  const v1 = createHmac("sha256", "segredo-teste").update(`id:abc123;request-id:req-1;ts:${ts};`).digest("hex");
  assert.equal(verifyWebhookSignature({ xSignature: `ts=${ts},v1=${v1}`, xRequestId: "req-1", dataId: "ABC123" }), true);
  assert.equal(verifyWebhookSignature({ xSignature: `ts=${ts},v1=${"0".repeat(64)}`, xRequestId: "req-1", dataId: "ABC123" }), false);
  assert.equal(verifyWebhookSignature({ xSignature: null, xRequestId: "req-1", dataId: "1" }), false);
});

test("análise de cores e escolha de tema", async () => {
  const { analyzeColors, themeFromColors } = await import("../src/lib/ai/analyze");
  const green = await sharp({ create: { width: 64, height: 64, channels: 3, background: { r: 20, g: 200, b: 90 } } }).png().toBuffer();
  const c = await analyzeColors(green);
  assert.equal(themeFromColors(c), "tropical");
  const dark = await sharp({ create: { width: 64, height: 64, channels: 3, background: { r: 15, g: 15, b: 20 } } }).png().toBuffer();
  assert.equal(themeFromColors(await analyzeColors(dark)), "sombrio");
});

test("gênero só entra no prompt quando informado pelo vendedor", async () => {
  const { buildBackgroundPrompt } = await import("../src/lib/ai/prompt");
  const a = { palette: [{ hex: "#ff0000", share: 1 }], brightness: 0.5, saturation: 0.5, warmth: 0.5, hasTransparency: true, suggestedTheme: "epico" as const, vision: null };
  assert.match(buildBackgroundPrompt(a, "epico", "FEMININO", []), /seller describes the character as female/);
  assert.doesNotMatch(buildBackgroundPrompt(a, "epico", "NAO_INFORMADO", []), /male|female/i);
});

test("pipeline de arte gera imagem 1536x1024 sem chaves de API", async () => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  const { generateArt } = await import("../src/lib/ai/generate");
  const src = await sharp({ create: { width: 300, height: 300, channels: 3, background: { r: 200, g: 50, b: 50 } } }).png().toBuffer();
  const r = await generateArt({ source: src, theme: "futurista", gender: "NAO_INFORMADO", features: [], variation: 2, title: "Teste" });
  const m = await sharp(r.image).metadata();
  assert.equal(m.width, 1536);
  assert.equal(m.height, 1024);
  assert.equal(r.engine, "local");
});
