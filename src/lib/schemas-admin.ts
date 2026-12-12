import { z } from "zod";
import { prisma } from "./db";
import { ApiError } from "./api";

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(50),
  description: z.string().trim().max(200).optional(),
  icon: z.string().trim().max(30).default("sparkles"),
  active: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export const promoSchema = z.object({
  title: z.string().trim().min(3).max(80),
  subtitle: z.string().trim().max(160),
  ctaLabel: z.string().trim().min(2).max(30),
  ctaHref: z.string().trim().regex(/^\/[a-z0-9/?=&_#-]*$/i, "Use um link interno, ex.: /produtos?categoria=artes"),
  theme: z.enum(["gold", "arcane", "royal"]).default("gold"),
  active: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export async function assertImagesOwned(images: string[], userId: string, isStaff: boolean) {
  if (isStaff || !images.length) return;
  const owned = await prisma.upload.count({ where: { path: { in: images }, ownerId: userId } });
  if (owned !== new Set(images).size) throw new ApiError(403, "Use apenas imagens enviadas por você");
}
