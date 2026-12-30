import type { RuntimeContentPatch } from "@/lib/content";

export const DRAFT_STORAGE_KEY = "memory-tree-draft";

/** The preview opened from the editor carries ?draft=1 to read the local draft. */
export function isDraftPreview(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).has("draft");
}

export function readDraft(): RuntimeContentPatch | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && typeof data === "object" ? (data as RuntimeContentPatch) : null;
  } catch {
    return null;
  }
}

/**
 * Content precedence:
 *   1. ?draft=1 → local draft saved by create.html (in-browser preview only)
 *   2. ./content.json → published content placed in public/ (editable via create.html)
 *   3. built-in content/config.ts fallback
 */
export async function loadRuntimeContent(): Promise<RuntimeContentPatch | null> {
  if (typeof window === "undefined") return null;

  if (isDraftPreview()) {
    const draft = readDraft();
    if (draft) return draft;
  }

  try {
    const url = new URL("content.json", document.baseURI);
    url.searchParams.set("v", String(Date.now())); // bypass CDN / browser cache after a re-deploy
    const res = await fetch(url.toString(), { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === "object" ? (data as RuntimeContentPatch) : null;
  } catch {
    return null;
  }
}
