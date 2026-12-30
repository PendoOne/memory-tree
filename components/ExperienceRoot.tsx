"use client";

import { useEffect, useState } from "react";

import BirthdayExperience from "@/components/BirthdayExperience";
import { CONFIG, applyRuntimeContent } from "@/lib/content";
import { isDraftPreview, loadRuntimeContent } from "@/lib/runtimeConfig";

/**
 * Loads the published content.json (or the local draft for ?draft=1 previews)
 * before mounting the 3D experience, so every component sees the final content.
 */
export default function ExperienceRoot() {
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState(false);

  useEffect(() => {
    let alive = true;
    setDraft(isDraftPreview());
    loadRuntimeContent()
      .then((patch) => {
        if (!alive) return;
        if (patch) {
          try {
            applyRuntimeContent(patch);
            document.title = `Memory Tree — a birthday wish for ${CONFIG.name}`;
          } catch {
            /* keep the built-in content if the JSON is malformed */
          }
        }
        setReady(true);
      })
      .catch(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!ready) {
    return (
      <main className="app-root">
        <div className="lock-resolving" aria-hidden="true" />
      </main>
    );
  }

  return (
    <>
      <BirthdayExperience />
      {draft && (
        <a className="draft-pill" href="./create.html">
          ✎ 草稿预览 · 返回编辑
        </a>
      )}
    </>
  );
}
