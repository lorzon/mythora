import { ApiError, handler, ok } from "@/lib/api";
import { getProductPage } from "@/lib/product-page";

export const GET = handler(async (_req: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  const data = await getProductPage(slug);
  if (!data) throw new ApiError(404, "Produto não encontrado");
  return ok(data);
});
