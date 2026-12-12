import { NextResponse } from "next/server";
import { headers } from "next/headers";
import type { Role } from "@prisma/client";
import { ZodError, type ZodType } from "zod";
import { getSession, hasRole, type SessionUser } from "./auth";

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export const ok = (data: unknown, init?: number) => NextResponse.json(data, { status: init ?? 200 });

export function fail(err: unknown) {
  if (err instanceof ApiError) return NextResponse.json({ error: err.message, details: err.details }, { status: err.status });
  if (err instanceof ZodError)
    return NextResponse.json(
      { error: err.issues[0]?.message || "Dados inválidos", details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) },
      { status: 422 },
    );
  console.error("[api]", err);
  return NextResponse.json({ error: "Erro interno. Tente novamente em instantes." }, { status: 500 });
}

/** Envolve um handler com tratamento padrão de erros. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      return fail(e);
    }
  };
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconhecido";
}

/** Proteção CSRF: requisições com cookie que alteram dados precisam vir do mesmo site. */
async function assertSameOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!origin || !host) throw new ApiError(403, "Origem da requisição não permitida");
  try {
    if (new URL(origin).host !== host) throw new Error();
  } catch {
    throw new ApiError(403, "Origem da requisição não permitida");
  }
}

export async function requireUser(req: Request, minRole: Role = "BUYER"): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new ApiError(401, "Faça login para continuar");
  if (session.via === "cookie") await assertSameOrigin(req);
  if (!hasRole(session.user.role, minRole)) throw new ApiError(403, "Você não tem permissão para esta ação");
  return session.user;
}

export async function optionalUser(): Promise<SessionUser | null> {
  return (await getSession())?.user ?? null;
}

export async function parseJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "Corpo da requisição inválido");
  }
  return schema.parse(body);
}
