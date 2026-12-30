"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import { CloseIcon, SparkleIcon } from "@/components/icons";
import type { Language } from "@/lib/content";
import { COPY } from "@/lib/i18n";

type WishModalProps = {
  lang: Language;
  initialWish?: string;
  onSubmit: (wish: string) => void;
  onClose: () => void;
};

export default function WishModal({
  lang,
  initialWish = "",
  onSubmit,
  onClose,
}: WishModalProps) {
  const c = COPY[lang];
  const [wish, setWish] = useState(initialWish);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const trimmed = wish.trim();
  const canSubmit = trimmed.length > 0;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      className="modal-backdrop modal-backdrop--wish"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.28 } }}
      transition={{ duration: 0.38 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !canSubmit) onClose();
      }}
    >
      <motion.div
        className="wish-modal"
        role="dialog"
        aria-modal="true"
        aria-label={c.wish.aria}
        initial={{ opacity: 0, y: 34, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97, transition: { duration: 0.25 } }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="wish-modal__glow" aria-hidden="true" />
        <button
          type="button"
          className="modal-close wish-modal__close"
          onClick={onClose}
          aria-label={c.wish.close}
        >
          <CloseIcon />
        </button>

        <p className="modal-eyebrow wish-modal__eyebrow">
          <span aria-hidden="true">
            <SparkleIcon width={12} height={12} />
          </span>
          {c.wish.eyebrow}
        </p>

        <h2 className="wish-modal__title">{c.wish.title}</h2>
        <p className="wish-modal__hint">{c.wish.hint}</p>

        <div className="wish-modal__field">
          <textarea
            ref={inputRef}
            className="wish-modal__input"
            value={wish}
            onChange={(event) => setWish(event.target.value.slice(0, 160))}
            placeholder={c.wish.placeholder}
            aria-label={c.wish.placeholder}
            rows={3}
            spellCheck={false}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && canSubmit) {
                onSubmit(trimmed);
              }
            }}
          />
          <span className="wish-modal__count" aria-hidden="true">
            {wish.length}/160
          </span>
        </div>

        <button
          type="button"
          className="wish-modal__submit"
          disabled={!canSubmit}
          onClick={() => canSubmit && onSubmit(trimmed)}
        >
          <SparkleIcon width={14} height={14} />
          <span>{c.wish.submit}</span>
        </button>

        <button type="button" className="wish-modal__later" onClick={onClose}>
          {c.wish.close}
        </button>
      </motion.div>
    </motion.div>
  );
}
