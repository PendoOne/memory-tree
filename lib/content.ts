import { CONFIG, MAX_MEMORIES } from "@/content/config";
import type { Language, LetterConfig, MemoryItem } from "@/content/config";

export { CONFIG, MAX_MEMORIES };
export type { Language, LetterConfig, MemoryItem };

/** 兼容旧命名 */
export type PhotoContent = MemoryItem;
export type LetterContent = LetterConfig;

/** 只取前 MAX_MEMORIES 条（最多 8 条），最少保留 1 条。 */
export let memories: MemoryItem[] = CONFIG.memories.slice(0, MAX_MEMORIES);
export let photoCount = Math.max(1, memories.length);

/**
 * Runtime content patch, e.g. loaded from `public/content.json` (written by the
 * browser editor at /create.html) or from a local draft during preview.
 * Mutates CONFIG in place and refreshes the live `memories` / `photoCount`
 * bindings so the whole experience renders the new content without a rebuild.
 */
export type RuntimeContentPatch = {
  name?: string;
  from?: string;
  memories?: MemoryItem[];
  letter?: Partial<LetterConfig>;
  unlockTime?: string;
  lang?: Language;
  finalMessage?: string;
};

export function applyRuntimeContent(patch: RuntimeContentPatch) {
  if (!patch || typeof patch !== "object") return;
  if (typeof patch.name === "string" && patch.name.trim()) CONFIG.name = patch.name.trim();
  if (typeof patch.from === "string" && patch.from.trim()) CONFIG.from = patch.from.trim();

  if (Array.isArray(patch.memories)) {
    const cleaned: MemoryItem[] = patch.memories
      .filter(
        (m): m is MemoryItem =>
          !!m &&
          typeof m.img === "string" &&
          m.img.trim().length > 0 &&
          typeof m.title === "string" &&
          m.title.trim().length > 0,
      )
      .slice(0, MAX_MEMORIES)
      .map((m) => ({
        img: m.img.trim(),
        title: m.title.trim(),
        text: typeof m.text === "string" ? m.text : "",
        ...(typeof m.accent === "string" && m.accent ? { accent: m.accent } : {}),
      }));
    if (cleaned.length) CONFIG.memories = cleaned;
  }

  if (patch.letter && typeof patch.letter === "object") {
    const l = patch.letter;
    const base = CONFIG.letter;
    CONFIG.letter = {
      eyebrow: typeof l.eyebrow === "string" ? l.eyebrow : base.eyebrow,
      title: typeof l.title === "string" && l.title.trim() ? l.title : base.title,
      salutation: typeof l.salutation === "string" ? l.salutation : base.salutation,
      paragraphs: Array.isArray(l.paragraphs)
        ? l.paragraphs
            .filter((x): x is string => typeof x === "string")
            .map((x) => x.trim())
            .filter(Boolean)
        : base.paragraphs,
      signoff: typeof l.signoff === "string" && l.signoff.trim() ? l.signoff : base.signoff,
      signature: typeof l.signature === "string" ? l.signature : base.signature,
    };
  }

  if (typeof patch.unlockTime === "string") CONFIG.unlockTime = patch.unlockTime;
  if (patch.lang === "zh" || patch.lang === "en") CONFIG.lang = patch.lang;
  if (typeof patch.finalMessage === "string") CONFIG.finalMessage = patch.finalMessage;

  memories = CONFIG.memories.slice(0, MAX_MEMORIES);
  photoCount = Math.max(1, memories.length);
}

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
