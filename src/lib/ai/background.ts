import sharp from "sharp";
import { env } from "../env";
import type { Analysis, Theme } from "./analyze";

export const W = 1536;
export const H = 1024;

/** Gera o fundo com a API de imagens da OpenAI. Retorna null se não houver chave ou se falhar. */
export async function generateWithOpenAI(prompt: string): Promise<Buffer | null> {
  if (!env.openaiKey) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      signal: AbortSignal.timeout(120_000),
      headers: { Authorization: `Bearer ${env.openaiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: env.openaiImageModel, prompt, size: env.openaiImageSize, n: 1 }),
    });
    if (!res.ok) {
      console.error("[ai openai]", res.status, (await res.text()).slice(0, 400));
      return null;
    }
    const json = (await res.json()) as { data?: { b64_json?: string; url?: string }[] };
    const item = json.data?.[0];
    if (item?.b64_json) return Buffer.from(item.b64_json, "base64");
    if (item?.url) return Buffer.from(await (await fetch(item.url)).arrayBuffer());
    return null;
  } catch (e) {
    console.error("[ai openai]", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Gerador pseudoaleatório com semente — cada "variação" produz um fundo diferente e reproduzível. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)))));
  return "#" + ch.map((v) => v.toString(16).padStart(2, "0")).join("");
}

const THEME_BASE: Record<Theme, { bg: [string, string]; accent: string }> = {
  fantasia: { bg: ["#1a1040", "#0b0820"], accent: "#c4a7ff" },
  epico: { bg: ["#3a1408", "#0d0503"], accent: "#ffb347" },
  cinematografico: { bg: ["#101820", "#030507"], accent: "#ffd27a" },
  sombrio: { bg: ["#0b0f17", "#010203"], accent: "#6d7cff" },
  tropical: { bg: ["#04405a", "#021a26"], accent: "#3ef2c2" },
  mistico: { bg: ["#24104a", "#07031a"], accent: "#b46bff" },
  futurista: { bg: ["#041a3a", "#01060f"], accent: "#2de2ff" },
};

/** Motor local: cria um fundo em camadas (SVG) a partir da paleta e do tema. Funciona sem nenhuma chave de API. */
export async function generateProcedural(a: Analysis, theme: Theme, seed: number): Promise<Buffer> {
  const r = rng(seed * 7919 + theme.length * 131);
  const base = THEME_BASE[theme];
  const pal = a.palette.length ? a.palette.map((p) => p.hex) : [base.accent];
  const c1 = pal[0], c2 = pal[1] ?? base.accent, c3 = pal[2] ?? shade(c1, 0.3);
  const glowX = 0.3 + r() * 0.4, glowY = 0.35 + r() * 0.2;
  let shapes = "";

  // Raios de luz
  if (["epico", "cinematografico", "fantasia"].includes(theme)) {
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + r() * 0.3;
      const x2 = W * glowX + Math.cos(ang) * 1800, y2 = H * glowY + Math.sin(ang) * 1800;
      const x3 = W * glowX + Math.cos(ang + 0.06) * 1800, y3 = H * glowY + Math.sin(ang + 0.06) * 1800;
      shapes += `<polygon points="${W * glowX},${H * glowY} ${x2},${y2} ${x3},${y3}" fill="${i % 2 ? base.accent : c2}" opacity="${0.05 + r() * 0.06}"/>`;
    }
  }
  // Grade futurista
  if (theme === "futurista") {
    for (let i = -20; i <= 20; i++) shapes += `<line x1="${W / 2}" y1="${H * 0.55}" x2="${W / 2 + i * 160}" y2="${H}" stroke="${base.accent}" stroke-opacity="0.25" stroke-width="1.5"/>`;
    for (let j = 0; j < 9; j++) {
      const y = H * 0.55 + Math.pow(j / 8, 2) * H * 0.45;
      shapes += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${base.accent}" stroke-opacity="${0.1 + j * 0.03}" stroke-width="1.5"/>`;
    }
  }
  // Ondas (tropical / sombrio)
  if (theme === "tropical" || theme === "sombrio") {
    for (let i = 0; i < 6; i++) {
      const y = H * (0.62 + i * 0.07), amp = 18 + r() * 20, ph = r() * 400;
      let d = `M0 ${y}`;
      for (let x = 0; x <= W; x += 64) d += ` Q ${x + 32} ${y + Math.sin((x + ph) / 90) * amp} ${x + 64} ${y}`;
      d += ` L ${W} ${H} L 0 ${H} Z`;
      shapes += `<path d="${d}" fill="${theme === "tropical" ? shade(c2, -0.2 - i * 0.08) : shade("#1b2440", -i * 0.12)}" opacity="${0.35 + i * 0.08}"/>`;
    }
  }
  // Círculos rúnicos (místico / fantasia)
  if (theme === "mistico" || theme === "fantasia") {
    for (let i = 0; i < 3; i++) {
      const rad = 220 + i * 110;
      shapes += `<circle cx="${W / 2}" cy="${H * 0.5}" r="${rad}" fill="none" stroke="${base.accent}" stroke-opacity="${0.22 - i * 0.05}" stroke-width="2" stroke-dasharray="${4 + i * 6} ${10 + i * 8}"/>`;
    }
  }
  // Raios (sombrio)
  if (theme === "sombrio") {
    let x = W * (0.15 + r() * 0.7), y = 0, d = `M${x} ${y}`;
    while (y < H * 0.6) { x += (r() - 0.5) * 120; y += 40 + r() * 60; d += ` L${x} ${y}`; }
    shapes += `<path d="${d}" stroke="#cfd8ff" stroke-width="3" fill="none" opacity="0.7" filter="url(#blur4)"/><path d="${d}" stroke="#ffffff" stroke-width="1.2" fill="none"/>`;
  }
  // Partículas / bokeh
  const nParticles = theme === "cinematografico" ? 40 : 110;
  for (let i = 0; i < nParticles; i++) {
    const big = theme === "cinematografico";
    const rr = big ? 10 + r() * 40 : 1 + r() * 3.2;
    const col = [c2, c3, base.accent, "#ffffff"][Math.floor(r() * 4)];
    shapes += `<circle cx="${r() * W}" cy="${r() * H}" r="${rr}" fill="${col}" opacity="${big ? 0.08 + r() * 0.12 : 0.25 + r() * 0.6}"${big ? ' filter="url(#blur8)"' : ""}/>`;
  }
  // Barras de cinema
  const bars = theme === "cinematografico" ? `<rect width="${W}" height="70" fill="#000"/><rect y="${H - 70}" width="${W}" height="70" fill="#000"/>` : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="bg" cx="${glowX}" cy="${glowY}" r="0.9">
      <stop offset="0" stop-color="${shade(c1, -0.35)}"/>
      <stop offset="0.45" stop-color="${base.bg[0]}"/>
      <stop offset="1" stop-color="${base.bg[1]}"/>
    </radialGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${c2}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${c2}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${base.accent}" stop-opacity="0.35"/>
      <stop offset="1" stop-color="${base.accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.75"/>
    </radialGradient>
    <filter id="blur4"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="blur8"><feGaussianBlur stdDeviation="8"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <ellipse cx="${W * glowX}" cy="${H * glowY}" rx="${W * 0.45}" ry="${H * 0.5}" fill="url(#glow)"/>
  <ellipse cx="${W * (1 - glowX)}" cy="${H * 0.75}" rx="${W * 0.35}" ry="${H * 0.3}" fill="url(#glow2)"/>
  ${shapes}
  <rect width="${W}" height="${H}" fill="url(#vig)"/>
  ${bars}
</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
