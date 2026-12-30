"use client";

import {
  ReplayIcon,
  SoundOffIcon,
  SoundOnIcon,
  SparkleIcon,
} from "@/components/icons";
import { content, photoCount } from "@/lib/content";
import type { Stage } from "@/lib/types";

type HudProps = {
  stage: Stage;
  visitedCount: number;
  letterRead: boolean;
  starLit: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onReplay: () => void;
};

export default function Hud({
  stage,
  visitedCount,
  letterRead,
  starLit,
  soundOn,
  onToggleSound,
  onReplay,
}: HudProps) {
  const visible = stage === "awakening" || stage === "exploring";
  const guideVisible = stage === "exploring" && !starLit;
  const allMemories = visitedCount >= photoCount;

  return (
    <>
      <header className={`hud-top ${visible ? "is-visible" : ""}`}>
        <div className="brand" aria-label={`Memory Tree, for ${content.recipient.name}`}>
          <span className="brand__mark" aria-hidden="true">
            <SparkleIcon width={15} height={15} />
          </span>
          <span className="brand__text">
            <span className="brand__name">{content.intro.title}</span>
            <span className="brand__for">for {content.recipient.name}</span>
          </span>
        </div>

        <div className="hud-actions">
          <button
            type="button"
            className="hud-button"
            onClick={onToggleSound}
            aria-label={soundOn ? "Mute ambient sound" : "Turn ambient sound on"}
            aria-pressed={soundOn}
          >
            {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
            <span className="hud-button__label">{soundOn ? "Sound on" : "Sound off"}</span>
          </button>
          <button
            type="button"
            className="hud-button hud-button--icon"
            onClick={onReplay}
            aria-label="Start the experience again"
          >
            <ReplayIcon />
          </button>
        </div>
      </header>

      {stage === "awakening" && (
        <div className="awakening-caption" aria-live="polite">
          <span className="awakening-caption__script">Waking the tree</span>
          <span className="awakening-caption__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
      )}

      <div className={`hud-guide ${guideVisible ? "is-visible" : ""}`}>
        <p className="hud-guide__line">{content.guide.line}</p>
        <div className="hud-progress" aria-label="Progress through the experience">
          <div className={`hud-progress__item ${allMemories ? "is-done" : ""}`}>
            <span className="hud-progress__dot" aria-hidden="true" />
            <span>Memories</span>
            <span className="hud-progress__value">
              {visitedCount}/{photoCount}
            </span>
          </div>
          <span className="hud-progress__sep" aria-hidden="true" />
          <div className={`hud-progress__item ${letterRead ? "is-done" : ""}`}>
            <span className="hud-progress__dot" aria-hidden="true" />
            <span>Letter</span>
          </div>
          <span className="hud-progress__sep" aria-hidden="true" />
          <div className="hud-progress__item">
            <span className="hud-progress__dot hud-progress__dot--star" aria-hidden="true" />
            <span>Star</span>
          </div>
        </div>
      </div>
    </>
  );
}