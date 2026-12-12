import { mkdir, writeFile, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp, { type Sharp, type Metadata } from "sharp";
import { env } from "./env";
import { ApiError } from "./api";
import { prisma } from "./db";

const MIME: Record<string, string> = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", apk: "application/vnd.android.package-archive" };

const MAX_BYTES = 8 * 1024 * 1024;

function root() {
  return path.resolve(env.uploadDir);
}

/** Valida, remove metadados (EXIF/GPS) e converte para WebP. Retorna a URL pública. */
export async function saveImage(input: Buffer, folder: "products" | "ai" | "avatars", opts?: { maxSize?: number }) {
  if (input.length > MAX_BYTES) throw new ApiError(413, "Imagem muito grande (máx. 8 MB)");
  let img: Sharp;
  let meta: Metadata;
  try {
    img = sharp(input, { failOn: "error", limitInputPixels: 40_000_000 }).rotate();
    meta = await img.metadata();
  } catch {
    throw new ApiError(415, "Arquivo não é uma imagem válida");
  }
  if (!meta.format || !["jpeg", "png", "webp", "gif", "avif"].includes(meta.format))
    throw new ApiError(415, "Formato não suportado. Use JPG, PNG ou WebP.");
  const max = opts?.maxSize ?? 2048;
  const out = await img.resize({ width: max, height: max, fit: "inside", withoutEnlargement: true }).webp({ quality: 90 }).toBuffer({ resolveWithObject: true });
  return writeBuffer(out.data, folder, "webp", out.info.width, out.info.height);
}

export async function writeBuffer(data: Buffer, folder: string, ext: string, width: number, height: number) {
  const now = new Date();
  const rel = `${folder}/${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}/${randomBytes(12).toString("hex")}.${ext}`;
  const mime = MIME[ext] ?? `image/${ext}`;
  if (env.storageDriver === "db") {
    await prisma.storedFile.create({ data: { key: rel, mime, data: new Uint8Array(data) } });
  } else {
    const abs = path.join(root(), rel);
    await mkdir(path.dirname(abs), { recursive: true });
    await writeFile(abs, data);
  }
  return { url: `/api/files/${rel}`, rel, width, height, bytes: data.length, mime };
}

/** Lê um arquivo a partir da URL pública, impedindo path traversal. */
export async function readByUrl(url: string) {
  const rel = url.replace(/^\/api\/files\//, "");
  return readRel(rel);
}

export async function readRel(rel: string) {
  if (!/^[a-z0-9/_.-]+$/i.test(rel) || rel.includes("..")) throw new ApiError(400, "Caminho inválido");
  if (env.storageDriver === "db") {
    const f = await prisma.storedFile.findUnique({ where: { key: rel } });
    if (!f) throw new ApiError(404, "Arquivo não encontrado");
    return Buffer.from(f.data);
  }
  const abs = path.join(root(), rel);
  if (!abs.startsWith(root() + path.sep)) throw new ApiError(400, "Caminho inválido");
  try {
    await stat(abs);
  } catch {
    throw new ApiError(404, "Arquivo não encontrado");
  }
  return readFile(abs);
}
