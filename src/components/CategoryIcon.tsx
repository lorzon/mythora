import { Palette, Image as ImageIcon, BookOpen, GraduationCap, Clapperboard, Shield, Swords, Sparkles, UserRound, type LucideIcon } from "lucide-react";

const MAP: Record<string, LucideIcon> = { palette: Palette, image: ImageIcon, "book-open": BookOpen, "graduation-cap": GraduationCap, clapperboard: Clapperboard, shield: Shield, swords: Swords, sparkles: Sparkles, "user-round": UserRound };

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const I = MAP[name] ?? Sparkles;
  return <I className={className} />;
}
export const CATEGORY_ICONS = Object.keys(MAP);
