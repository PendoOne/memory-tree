"use client";

import {
  ReplayIcon,
  SoundOffIcon,
  SoundOnIcon,
  SparkleIcon,
} from "@/components/icons";
import { CONFIG, photoCount, type Language } from "@/lib/content";
import { COPY, fmt } from "@/lib/i18n";
import type { Stage } from "@/lib/types";

type HudProps = {
  stage: Stage;
  lang: Language;
  visitedCount: number;
  letterRead: boolean;
  wishDone: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onToggleLang: () => void;
  onReplay: () => void;
};

export default function Hud({
  stage,
  lang,
  visitedCount,
  letterRead,
  wishDone,
  soundOn,
  onToggleSound,
  onToggleLang,
  onReplay,
}: HudProps) {
  const c = COPY[lang];
  const visible = stage !== "finale";
  const started = stage !== "intro";
  const guideVisible = stage === "exploring" && !wishDone;
  const allMemories = visitedCount >= photoCount;

  const guide = allMemories
    ? letterRead
      ? c.hud.guideLetter
      : c.hud.guideAll
    : c.hud.guide;

  return (
    <>
      <header className={`hud-top ${visible ? "is-visible" : ""} ${stage === "intro" ? "is-intro" : ""}`}>
        <div
          className="brand"
          aria-label={`Memory Tree, ${fmt(c.brandFor, { name: CONFIG.name })}`}
        >
          <span className="brand__mark" aria-hidden="true">
            <SparkleIcon width={15} height={15} />
          </span>
          <span className="brand__text">
            <span className="brand__name">Memory Tree</span>
            <span className="brand__for">{fmt(c.brandFor, { name: CONFIG.name })}</span>
          </span>
        </div>

        <div className="hud-actions">
          <button
            type="button"
            className="hud-button hud-button--lang"
            onClick={onToggleLang}
            aria-label={c.hud.langToggle}
            title={c.hud.langToggle}
          >
            <span>{c.hud.langLabel}</span>
          </button>
          {started && (
            <>
              <button
                type="button"
                className="hud-button"
                onClick={onToggleSound}
                aria-label={soundOn ? c.hud.muteAria : c.hud.unmuteAria}
                aria-pressed={soundOn}
              >
                {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
                <span className="hud-button__label">
                  {soundOn ? c.hud.soundOn : c.hud.soundOff}
                </span>
              </button>
              <button
                type="button"
                className="hud-button hud-button--icon"
                onClick={onReplay}
                aria-label={c.hud.replayAria}
              >
                <ReplayIcon />
              </button>
            </>
          )}
        </div>
      </header>

      {stage === "awakening" && (
        <div className="awakening-caption" aria-live="polite">
          <span className="awakening-caption__script">{c.awakening}</span>
          <span className="awakening-caption__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
      )}

      <div className={`hud-guide ${guideVisible ? "is-visible" : ""}`}>
        <p className="hud-guide__line">{guide}</p>
        <div className="hud-progress" aria-label={c.hud.progressAria}>
          <div className={`hud-progress__item ${allMemories ? "is-done" : ""}`}>
            <span className="hud-progress__dot" aria-hidden="true" />
            <span>{c.hud.memories}</span>
            <span className="hud-progress__value">
              {visitedCount}/{photoCount}
            </span>
          </div>
          <span className="hud-progress__sep" aria-hidden="true" />
          <div className={`hud-progress__item ${letterRead ? "is-done" : ""}`}>
            <span className="hud-progress__dot" aria-hidden="true" />
            <span>{c.hud.letter}</span>
          </div>
          <span className="hud-progress__sep" aria-hidden="true" />
          <div className={`hud-progress__item ${wishDone ? "is-done" : ""}`}>
            <span className="hud-progress__dot hud-progress__dot--star" aria-hidden="true" />
            <span>{c.hud.star}</span>
          </div>
        </div>
      </div>
    </>
  );
}
