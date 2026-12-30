"use client";

import { motion } from "framer-motion";

import { ReplayIcon, ShareIcon } from "@/components/icons";
import { CONFIG, getFinalMessage, type Language } from "@/lib/content";
import { COPY, fmt } from "@/lib/i18n";

type BirthdayEndingProps = {
  lang: Language;
  shared: boolean;
  onShare: () => void;
  onReplay: () => void;
};

const SPARKS = [
  { left: "8%", top: "18%", size: 10, delay: 0 },
  { left: "18%", top: "72%", size: 6, delay: 1.2 },
  { left: "33%", top: "12%", size: 5, delay: 2.1 },
  { left: "46%", top: "82%", size: 7, delay: 0.6 },
  { left: "63%", top: "24%", size: 6, delay: 1.8 },
  { left: "78%", top: "64%", size: 9, delay: 0.3 },
  { left: "90%", top: "16%", size: 6, delay: 1.5 },
  { left: "55%", top: "48%", size: 5, delay: 2.6 },
];

export default function BirthdayEnding({
  lang,
  shared,
  onShare,
  onReplay,
}: BirthdayEndingProps) {
  const c = COPY[lang];
  const greeting = fmt(c.ending.greeting, { name: CONFIG.name });
  const commaMatch = greeting.match(/[,，]/);
  const commaIndex = commaMatch ? commaMatch.index ?? -1 : -1;
  const greetingFirst =
    commaIndex >= 0 ? greeting.slice(0, commaIndex + 1) : greeting;
  const greetingSecond =
    commaIndex >= 0 ? greeting.slice(commaIndex + 1).trim() : "";
  const message = getFinalMessage();
  const signoff = fmt(c.ending.signoff, { from: CONFIG.from });

  const container = {
    hidden: {},
    show: { transition: { staggerChildren: 0.16, delayChildren: 0.35 } },
  };
  const item = {
    hidden: { opacity: 0, y: 24 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.95, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  return (
    <motion.section
      className="ending"
      aria-label={c.ending.aria}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.1, ease: "easeOut" }}
    >
      <div className="ending__veil" aria-hidden="true" />

      <div className="ending__sparks" aria-hidden="true">
        {SPARKS.map((spark, i) => (
          <span
            key={i}
            className="ending__spark"
            style={{
              left: spark.left,
              top: spark.top,
              fontSize: `${spark.size}px`,
              animationDelay: `${spark.delay}s`,
            }}
          >
            ✦
          </span>
        ))}
      </div>

      <motion.div
        className="ending__content"
        variants={container}
        initial="hidden"
        animate="show"
      >
        <motion.p className="ending__eyebrow" variants={item}>
          <span className="ending__eyebrow-line" aria-hidden="true" />
          {c.ending.eyebrow}
          <span className="ending__eyebrow-line" aria-hidden="true" />
        </motion.p>

        <motion.h2 className="ending__title" variants={item}>
          <span className="ending__title-first">{greetingFirst}</span>
          {greetingSecond && <span className="ending__title-second">{greetingSecond}</span>}
        </motion.h2>

        <motion.p className="ending__message" variants={item}>
          {message}
        </motion.p>

        <motion.div className="ending__rule" variants={item} aria-hidden="true">
          <span />
          <i>✦</i>
          <span />
        </motion.div>

        <motion.p className="ending__signoff" variants={item}>
          {signoff}
        </motion.p>

        <motion.div className="ending__actions" variants={item}>
          <button
            type="button"
            className="ending__button ending__button--primary"
            onClick={onShare}
          >
            <ShareIcon width={16} height={16} />
            <span>{shared ? c.ending.saved : c.ending.share}</span>
          </button>
          <button
            type="button"
            className="ending__button ending__button--ghost"
            onClick={onReplay}
          >
            <ReplayIcon width={16} height={16} />
            <span>{c.ending.replay}</span>
          </button>
        </motion.div>
      </motion.div>
    </motion.section>
  );
}
