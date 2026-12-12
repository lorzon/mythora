/* Testa a troca mensal da senha do proprietário com o envio de e-mail simulado (usa o banco local). */
import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";

process.env.RESEND_API_KEY = "re_test_fake";
const sent: { to: string[]; text: string }[] = [];
let failNext = false;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  if (String(url) === "https://api.resend.com/emails") {
    if (failNext) {
      failNext = false;
      return new Response("{\"message\":\"boom\"}", { status: 500 });
    }
    sent.push(JSON.parse(String(init?.body)));
    return Response.json({ id: "email_1" });
  }
  return realFetch(url, init);
}) as typeof fetch;

test("senha do proprietário: gera, envia e só troca depois do envio", async () => {
  const { prisma } = await import("../src/lib/db");
  const { rotateOwnerPassword, generatePassword } = await import("../src/lib/owner-password");
  assert.match(generatePassword(), /^[A-HJ-NP-Za-hj-np-z2-9]{4}(-[A-HJ-NP-Za-hj-np-z2-9]{4}){3}$/);

  const owner = await prisma.user.findFirstOrThrow({ where: { role: "OWNER" } });
  const backup = { passwordHash: owner.passwordHash, passwordRotatedAt: owner.passwordRotatedAt, tokenVersion: owner.tokenVersion };
  try {
    await prisma.user.update({ where: { id: owner.id }, data: { passwordRotatedAt: new Date("2020-01-01") } });

    // Falha no e-mail → senha antiga continua.
    failNext = true;
    const r0 = await rotateOwnerPassword();
    assert.equal(r0.rotated, false);
    const same = await prisma.user.findUniqueOrThrow({ where: { id: owner.id } });
    assert.equal(same.passwordHash, owner.passwordHash);
    assert.equal(same.passwordRotatedAt?.toISOString(), "2020-01-01T00:00:00.000Z");

    // Mês novo → troca e envia.
    const r1 = await rotateOwnerPassword();
    assert.equal(r1.rotated, true);
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0].to, [owner.email]);
    const pw = sent[0].text.match(/senha de proprietário é: (\S+)/)![1];
    const after = await prisma.user.findUniqueOrThrow({ where: { id: owner.id } });
    assert.ok(await bcrypt.compare(pw, after.passwordHash), "senha do e-mail funciona");
    assert.equal(after.tokenVersion, owner.tokenVersion + 1, "sessões antigas encerradas");

    // Mesmo mês → não troca de novo.
    const r2 = await rotateOwnerPassword();
    assert.equal(r2.rotated, false);
    assert.equal(sent.length, 1);

    // Botão "gerar agora" (force) → troca.
    const r3 = await rotateOwnerPassword({ force: true });
    assert.equal(r3.rotated, true);
    assert.equal(sent.length, 2);
  } finally {
    await prisma.user.update({ where: { id: owner.id }, data: backup });
    await prisma.$disconnect();
  }
});
