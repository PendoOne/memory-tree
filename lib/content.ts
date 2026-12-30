import { CONFIG, MAX_MEMORIES } from "@/content/config";
import type { Language, LetterConfig, MemoryItem } from "@/content/config";

export { CONFIG, MAX_MEMORIES };
export type { Language, LetterConfig, MemoryItem };

/** 兼容旧命名 */
export type PhotoContent = MemoryItem;
export type LetterContent = LetterConfig;

/** 只取前 MAX_MEMORIES 条（最多 8 条），最少保留 1 条。 */
export const memories: MemoryItem[] = CONFIG.memories.slice(0, MAX_MEMORIES);
export const photoCount = Math.max(1, memories.length);

export const site = {
  title: "Memory Tree",
  description:
    "A little magic is waiting for you. Step into a midnight garden, follow the golden lights, and unwrap a birthday wish made only for you.",
};

/** Replace {name} / {from} / {sender} tokens inside customer copy. */
export function fillTemplate(
  template: string,
  vars: { name?: string; from?: string } = {},
): string {
  return template
    .replaceAll("{name}", vars.name ?? CONFIG.name)
    .replaceAll("{from}", vars.from ?? CONFIG.from)
    .replaceAll("{sender}", vars.from ?? CONFIG.from);
}

/** Normalised letter with safe defaults for optional fields. */
export function getLetter(): {
  eyebrow: string;
  title: string;
  salutation: string;
  paragraphs: string[];
  signoff: string;
  signature: string;
} {
  const l = CONFIG.letter;
  return {
    eyebrow: l.eyebrow ?? "",
    title: l.title,
    salutation: l.salutation ?? "",
    paragraphs: Array.isArray(l.paragraphs) ? l.paragraphs : [],
    signoff: l.signoff,
    signature: l.signature ?? CONFIG.from,
  };
}

/** The final blessing shown on the ending page and the keepsake card. */
export function getFinalMessage(): string {
  const fallback =
    "May this year feel like golden light on a winter night — warm, a little magical, and full of moments worth keeping.";
  return fillTemplate((CONFIG.finalMessage || fallback).trim() || fallback);
}

export function defaultLang(): Language {
  return CONFIG.lang === "en" ? "en" : "zh";
}
