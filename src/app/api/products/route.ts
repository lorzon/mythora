import { handler, ok } from "@/lib/api";
import { searchProducts } from "@/lib/catalog";

export const GET = handler(async (req: Request) => {
  const u = new URL(req.url);
  const r = await searchProducts({
    q: u.searchParams.get("q")?.slice(0, 80) || undefined,
    categoria: u.searchParams.get("categoria") || undefined,
    sort: u.searchParams.get("sort") || undefined,
    vendedor: u.searchParams.get("vendedor") || undefined,
    page: Number(u.searchParams.get("page") || 1),
    perPage: Number(u.searchParams.get("perPage") || 12),
  });
  return ok(r);
});
