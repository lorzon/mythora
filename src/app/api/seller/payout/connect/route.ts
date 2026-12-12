import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession, hasRole } from "@/lib/auth";
import { env } from "@/lib/env";
import { oauthAuthorizeUrl } from "@/lib/mercadopago";

/** Inicia a conexão OAuth com o Mercado Pago para o vendedor receber direto na conta dele. */
export async function GET() {
  const s = await getSession();
  if (!s || !hasRole(s.user.role, "SELLER")) return NextResponse.redirect(`${env.appUrl}/entrar`);
  if (!env.mpClientId) return NextResponse.redirect(`${env.appUrl}/painel/recebimentos?erro=nao-configurado`);
  const state = randomBytes(24).toString("hex");
  (await cookies()).set("mp_oauth_state", state, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600, path: "/" });
  return NextResponse.redirect(oauthAuthorizeUrl(state));
}
