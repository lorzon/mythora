import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";
import type { Role, User } from "@prisma/client";
import { prisma } from "./db";
import { env } from "./env";
import { ensureSecrets } from "./secrets";

export const SESSION_COOKIE = "mythora_session";
const SESSION_DAYS = 14;

export type SessionUser = Pick<User, "id" | "email" | "name" | "role" | "avatarUrl" | "verifiedSeller">;

const ROLE_RANK: Record<Role, number> = { BUYER: 0, SELLER: 1, ADMIN: 2, OWNER: 3 };
export const hasRole = (role: Role, min: Role) => ROLE_RANK[role] >= ROLE_RANK[min];

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}
export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

const secret = async () => {
  await ensureSecrets();
  return new TextEncoder().encode(env.authSecret);
};

export async function createSessionToken(user: Pick<User, "id" | "tokenVersion">) {
  return new SignJWT({ v: user.tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(await secret());
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Lê a sessão do cookie (site) ou do cabeçalho Authorization: Bearer (app Android). */
export async function getSession(): Promise<{ user: SessionUser; via: "cookie" | "bearer" } | null> {
  const h = await headers();
  let token: string | undefined;
  let via: "cookie" | "bearer" = "cookie";
  const authz = h.get("authorization");
  if (authz?.startsWith("Bearer ")) {
    token = authz.slice(7);
    via = "bearer";
  } else {
    token = (await cookies()).get(SESSION_COOKIE)?.value;
  }
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await secret(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, avatarUrl: true, verifiedSeller: true, active: true, tokenVersion: true },
    });
    if (!user || !user.active || user.tokenVersion !== payload.v) return null;
    const { active: _a, tokenVersion: _t, ...safe } = user;
    return { user: safe, via };
  } catch {
    return null;
  }
}

export async function currentUser() {
  return (await getSession())?.user ?? null;
}
