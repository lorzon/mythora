import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { currentUser, hasRole } from "./auth";

export async function requirePageUser(next: string, min: Role = "BUYER") {
  const user = await currentUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  if (!hasRole(user.role, min)) redirect("/?acesso=negado");
  return user;
}
