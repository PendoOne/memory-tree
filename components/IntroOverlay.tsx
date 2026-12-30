"use client";

import { motion } from "framer-motion";

import type { Language } from "@/lib/content";
import { COPY, fmt } from "@/lib/i18n";

type IntroOverlayProps = {
  lang: Language;
  onBegin: () => void;
};

export default function IntroOverlay({ lang, onBegin }: IntroOverlayProps) {
  const c = COPY[lang];
  const line = c.intro.line;
  const cta = c.intro.cta;

  return (
    <motion.div
      className="intro-overlay"
      role="button"
      tabIndex={0}
      aria-label={c.intro.ariaLine}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 1.15, ease: "easeInOut" } }}
      onClick={onBegin}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onBegin();
        }
      }}
    >
      <div className="intro-scrim" aria-hidden="true" />

      <motion.div
        className="intro-content"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.4, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="intro-eyebrow">
          <span className="intro-eyebrow__line" aria-hidden="true" />
          {c.intro.eyebrow}
          <span className="intro-eyebrow__line" aria-hidden="true" />
        </p>

        <h1 className="intro-title" aria-label="Memory Tree">
          <span className="intro-title__first">Memory</span>
          <span className="intro-title__second">Tree</span>
        </h1>

        <div className="intro-flourish" aria-hidden="true">
          <span />
          <i>✦</i>
          <span />
        </div>

        <p className="intro-line">{line}</p>

        <button
          type="button"
          className="begin-button"
          onClick={(event) => {
            event.stopPropagation();
            onBegin();
          }}
        >
          <span className="begin-button__ring" aria-hidden="true" />
          <span className="begin-button__dot" aria-hidden="true" />
          <span>{cta}</span>
        </button>

        <p className="intro-hint">
          <span aria-hidden="true">✧</span> {c.intro.hint}
        </p>
      </motion.div>

      <div className="intro-footer" aria-hidden="true">
        <span>{c.intro.footerLeft}</span>
        <span className="intro-footer__dot">·</span>
        <span>{c.intro.footerRight}</span>
      </div>

      <a
        className="intro-create"
        href="./create.html"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <span aria-hidden="true">✎</span> {c.intro.create}
      </a>
    </motion.div>
  );
}
