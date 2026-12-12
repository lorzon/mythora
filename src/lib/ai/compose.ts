import sharp, { type OverlayOptions } from "sharp";
import type { Analysis, Theme } from "./analyze";
import { W, H } from "./background";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

const THEME_LABEL: Record<Theme, string> = {
  fantasia: "FANTASIA", epico: "ÉPICO", cinematografico: "CINEMATOGRÁFICO", sombrio: "SOMBRIO", tropical: "TROPICAL", mistico: "MÍSTICO", futurista: "FUTURISTA",
};

/** Sombra + brilho a partir do canal alfa de uma camada. */
async function glowFor(layer: Buffer, color: string, blur: number, opacity: number) {
  const { width, height } = await sharp(layer).metadata();
  const alpha = await sharp(layer).ensureAlpha().extractChannel("alpha").toBuffer();
  const n = parseInt(color.slice(1), 16);
  const solid = await sharp({ create: { width: width!, height: height!, channels: 3, background: { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 } } })
    .joinChannel(alpha)
    .png()
    .toBuffer();
  const pad = blur * 3;
  return sharp(solid)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .blur(blur)
    .ensureAlpha(opacity)
    .composite([{ input: Buffer.from([255, 255, 255, Math.round(255 * opacity)]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }])
    .png()
    .toBuffer()
    .then((b) => ({ buf: b, pad }));
}

/** Coloca a imagem original num "card" com borda arredondada (para fotos sem transparência). */
async function asCard(img: Buffer, w: number, h: number, accent: string) {
  const fitted = await sharp(img).resize(w, h, { fit: "inside" }).png().toBuffer({ resolveWithObject: true });
  const fw = fitted.info.width, fh = fitted.info.height, r = 28, b = 6;
  const mask = Buffer.from(`<svg width="${fw}" height="${fh}"><rect width="${fw}" height="${fh}" rx="${r}" fill="#fff"/></svg>`);
  const rounded = await sharp(fitted.data).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  const frame = Buffer.from(
    `<svg width="${fw + b * 2}" height="${fh + b * 2}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe29a"/><stop offset="0.5" stop-color="${accent}"/><stop offset="1" stop-color="#b8860b"/></linearGradient></defs><rect width="${fw + b * 2}" height="${fh + b * 2}" rx="${r + b}" fill="url(#g)"/></svg>`,
  );
  return sharp(frame).composite([{ input: rounded, left: b, top: b }]).png().toBuffer();
}

export async function compose(opts: {
  background: Buffer;
  product: Buffer;
  avatar?: Buffer | null;
  analysis: Analysis;
  theme: Theme;
  title?: string;
}) {
  const { analysis, theme } = opts;
  const accent = analysis.palette[1]?.hex ?? analysis.palette[0]?.hex ?? "#8b5cf6";
  const bg = await sharp(opts.background).resize(W, H, { fit: "cover" }).png().toBuffer();
  const layers: OverlayOptions[] = [];

  const hasAvatar = Boolean(opts.avatar);
  // Área do produto: centro (sem avatar) ou à direita (com avatar à esquerda).
  const box = hasAvatar ? { x: 760, y: 150, w: 680, h: 640 } : { x: 268, y: 110, w: 1000, h: 700 };

  let productLayer: Buffer;
  if (analysis.hasTransparency) {
    productLayer = await sharp(opts.product).resize(box.w, box.h, { fit: "inside" }).png().toBuffer();
  } else {
    productLayer = await asCard(opts.product, box.w - 40, box.h - 40, accent);
  }
  const pm = await sharp(productLayer).metadata();
  const px = Math.round(box.x + (box.w - pm.width!) / 2), py = Math.round(box.y + (box.h - pm.height!) / 2);

  // Brilho atrás do produto
  const g = await glowFor(productLayer, accent, 28, 0.85);
  layers.push({ input: g.buf, left: px - g.pad, top: py - g.pad });
  // Sombra projetada
  const sh = await glowFor(productLayer, "#000000", 18, 0.6);
  layers.push({ input: sh.buf, left: px - sh.pad + 14, top: py - sh.pad + 22 });

  if (opts.avatar) {
    const av = await sharp(opts.avatar).resize(620, 760, { fit: "inside" }).png().toBuffer();
    const am = await sharp(av).metadata();
    const ax = 110, ay = H - am.height! - 90;
    const ag = await glowFor(av, analysis.palette[0]?.hex ?? accent, 22, 0.75);
    layers.push({ input: ag.buf, left: ax - ag.pad, top: ay - ag.pad });
    layers.push({ input: av, left: ax, top: ay });
  }
  layers.push({ input: productLayer, left: px, top: py });

  // Faixa de título + selo
  const title = (opts.title || "").trim().slice(0, 48);
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.78"/></linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe7a3"/><stop offset="1" stop-color="#d4a017"/></linearGradient>
    </defs>
    <rect y="${H - 230}" width="${W}" height="230" fill="url(#fade)"/>
    <rect x="${W - 300}" y="40" width="250" height="54" rx="27" fill="#0b0820" fill-opacity="0.7" stroke="url(#gold)" stroke-width="2"/>
    <text x="${W - 175}" y="75" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="4" fill="url(#gold)">${THEME_LABEL[theme]}</text>
    ${title ? `<text x="60" y="${H - 70}" font-family="DejaVu Sans, Arial, sans-serif" font-size="58" font-weight="800" fill="#ffffff" stroke="#000" stroke-opacity="0.35" stroke-width="2">${esc(title)}</text>` : ""}
    <text x="62" y="${H - 30}" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="6" fill="url(#gold)">MYTHORA · MARKETPLACE</text>
    <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="34" fill="none" stroke="url(#gold)" stroke-opacity="0.55" stroke-width="3"/>
  </svg>`;
  layers.push({ input: Buffer.from(overlay), left: 0, top: 0 });

  return sharp(bg).composite(layers).webp({ quality: 92 }).toBuffer();
}
