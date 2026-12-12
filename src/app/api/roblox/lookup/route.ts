import { ApiError, handler, ok, requireUser } from "@/lib/api";
import { lookupRobloxUser } from "@/lib/roblox";
import { rateLimit } from "@/lib/rate-limit";

export const GET = handler(async (req: Request) => {
  const me = await requireUser(req, "SELLER");
  rateLimit(`roblox:${me.id}`, 30, 60 * 1000);
  const username = new URL(req.url).searchParams.get("username");
  if (!username) throw new ApiError(400, "Informe o nome de usuário");
  return ok({ profile: await lookupRobloxUser(username) });
});
