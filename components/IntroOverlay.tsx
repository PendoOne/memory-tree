"use client";

import { motion } from "framer-motion";

import { content } from "@/lib/content";

type IntroOverlayProps = {
  onBegin: () => void;
  title?: string;
};

export default function IntroOverlay({ onBegin }: IntroOverlayProps) {
  return (
    <motion.div
      className="intro-overlay"
      role="button"
      tabIndex={0}
      aria-label={`${content.intro.line} ${content.intro.cta}`}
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
          {content.intro.eyebrow}
          <span className="intro-eyebrow__line" aria-hidden="true" />
        </p>

        <h1 className="intro-title" aria-label={content.intro.title}>
          <span className="intro-title__first">Memory</span>
          <span className="intro-title__second">Tree</span>
        </h1>

        <div className="intro-flourish" aria-hidden="true">
          <span />
          <i>✦</i>
          <span />
        </div>

        <p className="intro-line">{content.intro.line}</p>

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
          <span>{content.intro.cta}</span>
        </button>

        <p className="intro-hint">
          <span aria-hidden="true">✧</span> Best experienced with sound on
        </p>
      </motion.div>

      <div className="intro-footer" aria-hidden="true">
        <span>An interactive birthday keepsake</span>
        <span className="intro-footer__dot">·</span>
        <span>Made to be kept</span>
      </div>
    </motion.div>
  );
}