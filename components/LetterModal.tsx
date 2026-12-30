"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

import { CloseIcon } from "@/components/icons";
import type { LetterContent } from "@/lib/content";

type LetterModalProps = {
  letter: LetterContent;
  onClose: () => void;
};

export default function LetterModal({ letter, onClose }: LetterModalProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, []);

  return (
    <motion.div
      className="modal-backdrop modal-backdrop--letter"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      transition={{ duration: 0.4 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.article
        className="letter-modal"
        role="dialog"
        aria-modal="true"
        aria-label={letter.title}
        initial={{ opacity: 0, y: 46, rotateX: 7, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        exit={{ opacity: 0, y: 22, scale: 0.97, transition: { duration: 0.25 } }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformPerspective: 1200 }}
      >
        <div className="letter-modal__glow" aria-hidden="true" />

        <button
          type="button"
          className="letter-close"
          onClick={onClose}
          aria-label="Fold the letter and return to the tree"
        >
          <CloseIcon />
        </button>

        <div className="letter-paper" ref={scrollRef}>
          <div className="letter-paper__inner">
            <p className="letter-eyebrow">
              <span aria-hidden="true">✦</span>
              {letter.eyebrow}
              <span aria-hidden="true">✦</span>
            </p>

            <p className="letter-salutation">{letter.salutation}</p>
            <h2 className="letter-title">{letter.title}</h2>

            <div className="letter-rule" aria-hidden="true">
              <span />
              <i />
              <span />
            </div>

            <div className="letter-body">
              {letter.paragraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            <div className="letter-signoff">
              <p>{letter.signoff}</p>
              <p className="letter-signature">{letter.signature}</p>
            </div>

            <div className="letter-seal" aria-hidden="true">
              <span className="letter-seal__ring" />
              <span className="letter-seal__letter">
                {letter.signature.trim().charAt(0).toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        <div className="letter-modal__footer">
          <span className="letter-modal__footer-text">
            The star is waiting whenever you are ready
          </span>
          <button type="button" className="letter-fold-button" onClick={onClose}>
            Fold the letter
          </button>
        </div>
      </motion.article>
    </motion.div>
  );
}