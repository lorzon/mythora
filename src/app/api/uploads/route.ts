import { prisma } from "@/lib/db";
import { ApiError, handler, ok, requireUser } from "@/lib/api";
import { saveImage } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";

export const POST = handler(async (req: Request) => {
  const me = await requireUser(req, "SELLER");
  rateLimit(`upload:${me.id}`, 60, 60 * 60 * 1000);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Envie um arquivo no campo 'file'");
  const saved = await saveImage(Buffer.from(await file.arrayBuffer()), "products");
  await prisma.upload.create({ data: { path: saved.url, mime: saved.mime, width: saved.width, height: saved.height, bytes: saved.bytes, ownerId: me.id } });
  return ok({ url: saved.url, width: saved.width, height: saved.height }, 201);
});
