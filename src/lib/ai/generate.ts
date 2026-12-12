import { analyze, THEMES, type Theme } from "./analyze";
import { buildBackgroundPrompt } from "./prompt";
import { generateProcedural, generateWithOpenAI } from "./background";
import { compose } from "./compose";

export async function generateArt(input: {
  source: Buffer;
  avatar?: Buffer | null;
  theme: Theme | "auto";
  title?: string;
  gender: string;
  features: string[];
  variation: number;
}) {
  const analysis = await analyze(input.source, input.avatar);
  let theme: Theme = input.theme === "auto" ? analysis.suggestedTheme : input.theme;
  if (input.theme === "auto" && input.variation > 0) {
    // Em "automático", cada nova versão alterna para temas vizinhos.
    theme = THEMES[(THEMES.indexOf(analysis.suggestedTheme) + input.variation) % THEMES.length];
  }
  const prompt = buildBackgroundPrompt(analysis, theme, input.gender, input.features);
  let engine = "openai";
  let background = await generateWithOpenAI(prompt);
  if (!background) {
    engine = "local";
    background = await generateProcedural(analysis, theme, input.variation + 1);
  }
  const image = await compose({ background, product: input.source, avatar: input.avatar, analysis, theme, title: input.title });
  return { image, analysis, theme, prompt, engine };
}
