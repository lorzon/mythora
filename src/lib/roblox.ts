import { ApiError } from "./api";

/**
 * Consulta somente APIs PÚBLICAS e oficiais do Roblox:
 *  - users.roblox.com/v1/usernames/users  (nome -> id)
 *  - users.roblox.com/v1/users/{id}       (perfil público)
 *  - thumbnails.roblox.com/v1/users/...    (avatar e foto de perfil)
 * Nunca pede senha, cookie ou qualquer dado privado.
 */
export type RobloxProfile = {
  userId: string;
  username: string;
  displayName: string;
  description: string;
  created: string | null;
  avatarUrl: string | null;
  headshotUrl: string | null;
  profileUrl: string;
};

const cache = new Map<string, { at: number; data: RobloxProfile }>();
const TTL = 10 * 60 * 1000;

async function getJson(url: string, init?: RequestInit) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8000), headers: { "content-type": "application/json", accept: "application/json", ...(init?.headers || {}) } });
  if (res.status === 429) throw new ApiError(429, "O Roblox limitou as consultas. Tente novamente em alguns segundos.");
  if (!res.ok) throw new ApiError(502, "Não foi possível consultar o Roblox agora.");
  return res.json();
}

export async function lookupRobloxUser(usernameRaw: string): Promise<RobloxProfile> {
  const username = usernameRaw.trim();
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) throw new ApiError(422, "Nome de usuário Roblox inválido (3 a 20 letras, números ou _)");
  const key = username.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  const found = await getJson("https://users.roblox.com/v1/usernames/users", {
    method: "POST",
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
  });
  const basic = found?.data?.[0];
  if (!basic?.id) throw new ApiError(404, "Usuário Roblox não encontrado");
  const id = String(basic.id);

  const [profile, avatar, headshot] = await Promise.all([
    getJson(`https://users.roblox.com/v1/users/${id}`).catch(() => null),
    getJson(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${id}&size=720x720&format=Png&isCircular=false`).catch(() => null),
    getJson(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${id}&size=420x420&format=Png&isCircular=false`).catch(() => null),
  ]);

  const data: RobloxProfile = {
    userId: id,
    username: profile?.name ?? basic.name,
    displayName: profile?.displayName ?? basic.displayName ?? basic.name,
    description: (profile?.description ?? "").slice(0, 500),
    created: profile?.created ?? null,
    avatarUrl: avatar?.data?.[0]?.state === "Completed" ? avatar.data[0].imageUrl : null,
    headshotUrl: headshot?.data?.[0]?.state === "Completed" ? headshot.data[0].imageUrl : null,
    profileUrl: `https://www.roblox.com/users/${id}/profile`,
  };
  cache.set(key, { at: Date.now(), data });
  return data;
}

/** Baixa uma imagem do CDN do Roblox (apenas domínios rbxcdn.com). */
export async function fetchRobloxImage(url: string): Promise<Buffer | null> {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !u.hostname.endsWith(".rbxcdn.com")) return null;
    const res = await fetch(u, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}
