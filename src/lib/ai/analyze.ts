import sharp from "sharp";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { env } from "../env";

export type Theme = "fantasia" | "epico" | "cinematografico" | "sombrio" | "tropical" | "mistico" | "futurista";
export const THEMES: Theme[] = ["fantasia", "epico", "cinematografico", "sombrio", "tropical", "mistico", "futurista"];

export type ColorInfo = { hex: string; share: number };
export type Analysis = {
  palette: ColorInfo[];
  brightness: number; // 0..1
  saturation: number; // 0..1
  warmth: number; // -1 (frio) .. 1 (quente)
  hasTransparency: boolean;
  suggestedTheme: Theme;
  vision: null | {
    subject: string;
    style: string;
    mainElements: string[];
    mood: string;
    suggestedTheme: Theme;
    backgroundIdea: string;
  };
};

const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

function rgbToHsl(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return { h, s, l };
}

/** Extrai cores predominantes com k-means sobre os pixels visíveis (ignora transparência). */
export async function analyzeColors(input: Buffer) {
  const { data, info } = await sharp(input).resize(72, 72, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px: [number, number, number][] = [];
  let transparent = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 40) { transparent++; continue; }
    px.push([data[i], data[i + 1], data[i + 2]]);
  }
  const total = info.width * info.height;
  const hasTransparency = transparent / total > 0.08;
  if (px.length === 0) px.push([128, 128, 128]);

  const k = Math.min(6, px.length);
  let centers = Array.from({ length: k }, (_, i) => px[Math.floor((i * px.length) / k)].slice() as [number, number, number]);
  let assign = new Array(px.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    assign = px.map((p) => {
      let best = 0, bd = Infinity;
      centers.forEach((c, ci) => {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (d < bd) { bd = d; best = ci; }
      });
      return best;
    });
    centers = centers.map((c, ci) => {
      const members = px.filter((_, i) => assign[i] === ci);
      if (!members.length) return c;
      return [0, 1, 2].map((j) => members.reduce((s, m) => s + m[j], 0) / members.length) as [number, number, number];
    });
  }
  const counts = centers.map((_, ci) => assign.filter((a) => a === ci).length);
  const palette = centers
    .map((c, i) => ({ hex: toHex(...c), share: counts[i] / px.length, c }))
    .filter((p) => p.share > 0.02)
    .sort((a, b) => b.share - a.share);

  let bright = 0, sat = 0, warm = 0;
  for (const p of palette) {
    const { h, s, l } = rgbToHsl(...p.c);
    bright += l * p.share;
    sat += s * p.share;
    const w = s < 0.12 ? 0 : h < 70 || h > 320 ? 1 : h > 170 && h < 280 ? -1 : 0;
    warm += w * p.share;
  }
  const dominantHue = rgbToHsl(...palette[0].c).h;
  return {
    palette: palette.map(({ hex, share }) => ({ hex, share: Math.round(share * 100) / 100 })),
    brightness: bright,
    saturation: sat,
    warmth: warm,
    hasTransparency,
    dominantHue,
  };
}

export function themeFromColors(c: { brightness: number; saturation: number; warmth: number; dominantHue: number }): Theme {
  if (c.brightness < 0.22 && c.saturation < 0.35) return "sombrio";
  if (c.warmth > 0.35 && c.saturation > 0.4) return "epico";
  const h = c.dominantHue;
  if (h >= 75 && h < 165 && c.saturation > 0.3) return "tropical";
  if (h >= 255 && h < 320) return "mistico";
  if (h >= 170 && h < 255 && c.brightness > 0.35) return "futurista";
  if (c.saturation < 0.25) return "cinematografico";
  return "fantasia";
}

const VisionSchema = z.object({
  subject: z.string().describe("O que é o item/personagem principal, em português, até 15 palavras"),
  style: z.string().describe("Estilo visual (ex.: low-poly, cartoon, 3D brilhante), até 10 palavras"),
  mainElements: z.array(z.string()).describe("Até 6 elementos visuais principais"),
  mood: z.string().describe("Clima/emoção transmitido, até 8 palavras"),
  suggestedTheme: z.enum(["fantasia", "epico", "cinematografico", "sombrio", "tropical", "mistico", "futurista"]),
  backgroundIdea: z.string().describe("Ideia de cenário de fundo que combine, em inglês, até 40 palavras, sem pessoas"),
});

/** Análise visual com Claude (opcional). Nunca infere gênero: isso vem só do vendedor. */
export async function analyzeWithVision(input: Buffer): Promise<Analysis["vision"]> {
  if (!env.anthropicKey) return null;
  try {
    const png = await sharp(input).resize(768, 768, { fit: "inside" }).png().toBuffer();
    const client = new Anthropic({ apiKey: env.anthropicKey });
    const res = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low", format: zodOutputFormat(VisionSchema) },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/png", data: png.toString("base64") } },
            {
              type: "text",
              text:
                "Você é diretor de arte de um marketplace de itens de jogos. Analise a imagem de referência de um produto/avatar de jogo de blocos e descreva estilo, elementos e clima para criarmos um fundo promocional que combine. " +
                "Não descreva nem presuma gênero, idade ou etnia de personagens; descreva apenas aparência visual (cores, roupas, acessórios, poderes).",
            },
          ],
        },
      ],
    });
    if (res.stop_reason === "refusal") return null;
    return res.parsed_output ?? null;
  } catch (e) {
    console.error("[ai vision]", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function analyze(input: Buffer, extra?: Buffer | null): Promise<Analysis> {
  const colors = await analyzeColors(input);
  if (extra) {
    // Mistura as cores do avatar Roblox na paleta.
    const av = await analyzeColors(extra).catch(() => null);
    if (av) colors.palette = [...colors.palette.slice(0, 4), ...av.palette.slice(0, 2)];
  }
  const vision = await analyzeWithVision(input);
  return {
    palette: colors.palette,
    brightness: colors.brightness,
    saturation: colors.saturation,
    warmth: colors.warmth,
    hasTransparency: colors.hasTransparency,
    suggestedTheme: vision?.suggestedTheme ?? themeFromColors(colors),
    vision,
  };
}
