"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { Language } from "@/lib/content";
import { COPY } from "@/lib/i18n";

type LockScreenProps = {
  lang: Language;
  unlockAt: number;
  onToggleLang: () => void;
  onUnlocked: () => void;
};

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

export default function LockScreen({
  lang,
  unlockAt,
  onToggleLang,
  onUnlocked,
}: LockScreenProps) {
  const c = COPY[lang];
  const [now, setNow] = useState(() => Date.now());
  const unlockedRef = useRef(false);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (now >= unlockAt && !unlockedRef.current) {
      unlockedRef.current = true;
      onUnlocked();
    }
  }, [now, unlockAt, onUnlocked]);

  const left = unlockAt - now;
  const p = useMemo(() => parts(left), [left]);

  return (
    <div className="lock-screen" role="dialog" aria-modal="true" aria-label={c.lock.title}>
      <div className="lock-screen__sky" aria-hidden="true" />
      <div className="lock-screen__stars" aria-hidden="true">
        {Array.from({ length: 26 }).map((_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37 + 11) % 100}%`,
              top: `${(i * 53 + 7) % 72}%`,
              animationDelay: `${(i % 7) * 0.7}s`,
              fontSize: `${2 + (i % 4)}px`,
            }}
          />
        ))}
      </div>

      <button
        type="button"
        className="hud-button hud-button--lang lock-screen__lang"
        onClick={onToggleLang}
        aria-label={c.hud.langToggle}
      >
        {c.hud.langLabel}
      </button>

      <div className="lock-screen__inner">
        <div className="lock-tree" aria-hidden="true">
          <svg viewBox="0 0 220 260" role="presentation">
            <defs>
              <radialGradient id="lockGlow" cx="50%" cy="16%" r="62%">
                <stop offset="0%" stopColor="#FFD79A" stopOpacity="0.55" />
                <stop offset="45%" stopColor="#D6AE61" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#D6AE61" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="treeA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#173b2c" />
                <stop offset="100%" stopColor="#081a13" />
              </linearGradient>
              <linearGradient id="treeB" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1d4636" />
                <stop offset="100%" stopColor="#0a2018" />
              </linearGradient>
            </defs>
            <circle cx="110" cy="78" r="108" fill="url(#lockGlow)" />
            {/* star */}
            <path
              d="M110 4l5.4 12.6 13.6 1.2-10.3 9 3.1 13.3L110 33l-11.8 7.1 3.1-13.3-10.3-9 13.6-1.2z"
              fill="#D6AE61"
              opacity="0.92"
            />
            {/* snowy ground */}
            <ellipse cx="110" cy="240" rx="92" ry="10" fill="#0a2018" />
            <ellipse cx="110" cy="238" rx="62" ry="6" fill="#123024" opacity="0.7" />
            {/* trunk */}
            <rect x="103" y="206" width="14" height="32" rx="3" fill="#2a1b12" />
            {/* tiered silhouette */}
            <path d="M110 34 L150 110 L70 110 Z" fill="url(#treeB)" />
            <path d="M110 78 L164 158 L56 158 Z" fill="url(#treeA)" />
            <path d="M110 118 L178 206 L42 206 Z" fill="url(#treeB)" />
            <path d="M110 154 L188 224 L32 224 Z" fill="url(#treeA)" />
            {/* faint gold rim lights */}
            <path
              d="M110 34 L150 110 M110 78 L164 158 M110 118 L178 206 M110 154 L188 224"
              stroke="#D6AE61"
              strokeOpacity="0.28"
              strokeWidth="1.2"
              fill="none"
            />
            {[
              [96, 126, 2.2],
              [126, 178, 2.6],
              [88, 196, 2],
              [140, 142, 1.8],
              [74, 210, 2],
              [152, 210, 1.8],
              [106, 96, 1.6],
            ].map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} fill="#F2D28E" opacity="0.75" />
            ))}
          </svg>
        </div>

        <p className="lock-screen__eyebrow">Memory Tree</p>
        <h1 className="lock-screen__title">{c.lock.title}</h1>
        <p className="lock-screen__subtitle">{c.lock.subtitle}</p>

        <div className="lock-count" aria-live="off">
          {(
            [
              [p.days, c.lock.days],
              [p.hours, c.lock.hours],
              [p.minutes, c.lock.minutes],
              [p.seconds, c.lock.seconds],
            ] as Array<[number, string]>
          ).map(([value, label], i) => (
            <div className="lock-count__cell" key={i}>
              <span className="lock-count__num">{i === 0 ? value : pad(value)}</span>
              <span className="lock-count__label">{label}</span>
            </div>
          ))}
        </div>

        <p className="lock-screen__soon">{c.lock.soon}</p>
      </div>
    </div>
  );
}