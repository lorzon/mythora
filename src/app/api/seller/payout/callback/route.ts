import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { getSession, hasRole } from "@/lib/auth";
import { env } from "@/lib/env";
import { encrypt } from "@/lib/crypto";
import { oauthExchange } from "@/lib/mercadopago";
import { audit } from "@/lib/audit";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const s = await getSession();
  const jar = await cookies();
  const expected = jar.get("mp_oauth_state")?.value;
  jar.delete("mp_oauth_state");
  const back = (q: string) => NextResponse.redirect(`${env.appUrl}/painel/recebimentos?${q}`);
  if (!s || !hasRole(s.user.role, "SELLER")) return NextResponse.redirect(`${env.appUrl}/entrar`);
  const code = url.searchParams.get("code");
  if (!code || !expected || url.searchParams.get("state") !== expected) return back("erro=estado-invalido");
  try {
    const t = await oauthExchange({ grant_type: "authorization_code", code, redirect_uri: `${env.appUrl}/api/seller/payout/callback` });
    const data = {
      providerUserId: String(t.user_id),
      accessTokenEnc: encrypt(t.access_token),
      refreshTokenEnc: t.refresh_token ? encrypt(t.refresh_token) : null,
      publicKey: t.public_key,
      expiresAt: new Date(Date.now() + t.expires_in * 1000),
    };
    await prisma.sellerPayoutAccount.upsert({ where: { userId: s.user.id }, update: data, create: { ...data, userId: s.user.id } });
    await audit(s.user.id, "payout.connect", s.user.id, { providerUserId: data.providerUserId });
    return back("conectado=1");
  } catch {
    return back("erro=falha-conexao");
  }
}
