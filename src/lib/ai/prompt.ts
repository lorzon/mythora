import type { Analysis, Theme } from "./analyze";

const THEME_DIRECTION: Record<Theme, string> = {
  fantasia: "enchanted fantasy island, floating crystals, soft magical sparkles, dreamy volumetric light",
  epico: "epic battlefield horizon at sunset, dramatic god rays, flying embers, heroic scale",
  cinematografico: "cinematic wide shot, anamorphic lens flares, shallow depth of field bokeh, film color grading",
  sombrio: "dark stormy ocean at night, lightning, mist, deep shadows with rim light",
  tropical: "vibrant tropical archipelago, turquoise sea, palm silhouettes, bright sun, lush colors",
  mistico: "mystical arcane void, glowing runes, nebula swirls, purple and teal energy",
  futurista: "futuristic neon sky-harbor, holographic grid, sleek light trails, cyber glow",
};

export const GENDER_PROMPT: Record<string, string | null> = {
  MASCULINO: "The seller describes the character as male; respect the character's actual look and avoid stereotypes.",
  FEMININO: "The seller describes the character as female; respect the character's actual look and avoid stereotypes.",
  NAO_INFORMADO: null,
};

/** Monta o prompt do FUNDO (o produto original nunca é redesenhado; ele é composto por cima depois). */
export function buildBackgroundPrompt(a: Analysis, theme: Theme, gender: string, features: string[]) {
  const colors = a.palette.slice(0, 5).map((p) => p.hex).join(", ");
  const parts = [
    "Professional promotional background artwork for a premium video-game marketplace listing, 3:2 landscape.",
    `Art direction: ${THEME_DIRECTION[theme]}.`,
    a.vision?.backgroundIdea ? `Scene idea: ${a.vision.backgroundIdea}.` : null,
    `Color harmony built around this palette: ${colors}.`,
    a.vision ? `It must match a ${a.vision.style} subject (${a.vision.subject}) with a ${a.vision.mood} mood.` : null,
    gender ? GENDER_PROMPT[gender] : null,
    features.length ? `Subtle thematic nods to: ${features.slice(0, 5).join("; ")}.` : null,
    "Leave the central area clean and slightly darker so a product image can be placed on top.",
    "Background only: no characters, no people, no text, no letters, no logos, no watermarks, no UI.",
    "High detail, polished, commercial quality, soft vignette.",
  ];
  return parts.filter(Boolean).join(" ");
}
