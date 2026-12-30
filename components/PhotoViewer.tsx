"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";

import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from "@/components/icons";
import type { PhotoContent } from "@/lib/content";

type PhotoViewerProps = {
  photo: PhotoContent;
  index: number;
  total: number;
  visited: number[];
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (index: number) => void;
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI"];

export default function PhotoViewer({
  photo,
  index,
  total,
  visited,
  onClose,
  onPrev,
  onNext,
  onSelect,
}: PhotoViewerProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onPrev();
      if (event.key === "ArrowRight") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onPrev, onNext]);

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      transition={{ duration: 0.35 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        className="photo-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Memory ${index + 1} of ${total}: ${photo.title}`}
        initial={{ opacity: 0, y: 30, scale: 0.965 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.975, transition: { duration: 0.22 } }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="photo-modal__frame">
          <div className="photo-modal__imgwrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={photo.src}
              src={photo.src}
              alt={photo.title}
              className="photo-modal__img"
              draggable={false}
            />
            <div className="photo-modal__shade" aria-hidden="true" />
            <span className="photo-modal__stamp">
              Memory {ROMAN[index] ?? index + 1}
            </span>
            <span className="photo-modal__corner photo-modal__corner--tl" aria-hidden="true" />
            <span className="photo-modal__corner photo-modal__corner--br" aria-hidden="true" />
          </div>
        </div>

        <div className="photo-modal__copy">
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close memory and return to the tree"
          >
            <CloseIcon />
          </button>

          <p className="modal-eyebrow">
            Memory {String(index + 1).padStart(2, "0")}
            <span aria-hidden="true"> / </span>
            {String(total).padStart(2, "0")}
          </p>

          <h2 className="photo-modal__title">{photo.title}</h2>
          <p className="photo-modal__date">{photo.date}</p>

          <div className="modal-rule" aria-hidden="true">
            <span />
            <i style={{ background: photo.accent }} />
            <span />
          </div>

          <p className="photo-modal__text">{photo.text}</p>

          <div className="photo-modal__nav">
            <button
              type="button"
              className="photo-nav-button"
              onClick={onPrev}
              aria-label="Previous memory"
            >
              <ArrowLeftIcon />
              <span>Prev</span>
            </button>

            <div className="photo-dots" role="tablist" aria-label="Choose a memory">
              {Array.from({ length: total }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Open memory ${i + 1}`}
                  className={[
                    "photo-dot",
                    i === index ? "is-active" : "",
                    visited.includes(i) ? "is-visited" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => onSelect(i)}
                />
              ))}
            </div>

            <button
              type="button"
              className="photo-nav-button"
              onClick={onNext}
              aria-label="Next memory"
            >
              <span>Next</span>
              <ArrowRightIcon />
            </button>
          </div>

          <p className="photo-modal__foot">Close to return to the tree</p>
        </div>
      </motion.div>
    </motion.div>
  );
}