"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from "@/components/icons";
import type { Language, MemoryItem } from "@/lib/content";
import { COPY, fmt } from "@/lib/i18n";

const REVEAL_AT = 0.6; // 60% scratched → reveal the whole photo

type PhotoViewerProps = {
  memory: MemoryItem;
  index: number;
  total: number;
  visited: boolean;
  lang: Language;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (index: number) => void;
  onRevealed: (index: number) => void;
};

export default function PhotoViewer({
  memory,
  index,
  total,
  visited,
  lang,
  onClose,
  onPrev,
  onNext,
  onSelect,
  onRevealed,
}: PhotoViewerProps) {
  const c = COPY[lang];
  const num = String(index + 1).padStart(2, "0");
  const totalStr = String(total).padStart(2, "0");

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
        className="photo-modal photo-modal--scratch"
        role="dialog"
        aria-modal="true"
        aria-label={fmt(c.photo.dialogAria, { n: index + 1, total, title: memory.title })}
        initial={{ opacity: 0, y: 30, scale: 0.965 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.975, transition: { duration: 0.22 } }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <button
          type="button"
          className="modal-close scratch-close"
          onClick={onClose}
          aria-label={c.photo.close}
        >
          <CloseIcon />
        </button>

        <div className="photo-modal__frame">
          <ScratchCard
            key={memory.img}
            memory={memory}
            index={index}
            visited={visited}
            lang={lang}
            onRevealed={onRevealed}
          />
        </div>

        <div className="photo-modal__copy">
          <p className="modal-eyebrow">
            {fmt(c.photo.eyebrow, { n: num, total: totalStr })}
          </p>

          <h2 className="photo-modal__title">{memory.title}</h2>

          <div className="modal-rule" aria-hidden="true">
            <span />
            <i style={{ background: memory.accent ?? "#D6AE61" }} />
            <span />
          </div>

          <p className="photo-modal__text">{memory.text}</p>

          <div className="photo-modal__nav">
            <button
              type="button"
              className="photo-nav-button"
              onClick={onPrev}
              aria-label={c.photo.prev}
            >
              <ArrowLeftIcon />
              <span>{c.photo.prev}</span>
            </button>

            <div className="photo-dots" role="tablist" aria-label={c.photo.dotsAria}>
              {Array.from({ length: total }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={fmt(c.photo.dotAria, { n: i + 1 })}
                  className={[
                    "photo-dot",
                    i === index ? "is-active" : "",
                    i === index && visited ? "is-visited" : "",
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
              aria-label={c.photo.next}
            >
              <span>{c.photo.next}</span>
              <ArrowRightIcon />
            </button>
          </div>

          <p className="photo-modal__foot">{c.photo.foot}</p>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*                         Golden foil scratch card                          */
/* -------------------------------------------------------------------------- */

type ScratchCardProps = {
  memory: MemoryItem;
  index: number;
  visited: boolean;
  lang: Language;
  onRevealed: (index: number) => void;
};

function paintFoil(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scale: number,
  title: string,
  subtitle: string,
) {
  ctx.clearRect(0, 0, w, h);

  // brushed gold base
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#8a6524");
  g.addColorStop(0.22, "#d8b264");
  g.addColorStop(0.42, "#f3dc9c");
  g.addColorStop(0.58, "#c2933f");
  g.addColorStop(0.78, "#e8c575");
  g.addColorStop(1, "#8a6524");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // soft light pools
  const glow = ctx.createRadialGradient(w * 0.28, h * 0.2, 0, w * 0.28, h * 0.2, w * 0.7);
  glow.addColorStop(0, "rgba(255, 248, 220, 0.55)");
  glow.addColorStop(0.5, "rgba(255, 236, 180, 0.12)");
  glow.addColorStop(1, "rgba(255, 236, 180, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // diagonal sheen bands
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 5);
  for (let i = -8; i < 8; i++) {
    const x = i * w * 0.16;
    const band = ctx.createLinearGradient(x, 0, x + w * 0.09, 0);
    band.addColorStop(0, "rgba(255, 255, 255, 0)");
    band.addColorStop(0.5, "rgba(255, 250, 232, 0.16)");
    band.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = band;
    ctx.fillRect(x, -h, w * 0.09, h * 2);
  }
  ctx.restore();

  // tiny star pattern
  const step = 46 * scale;
  ctx.fillStyle = "rgba(104, 73, 22, 0.36)";
  for (let y = step * 0.6, row = 0; y < h; y += step, row++) {
    for (let x = (row % 2 ? step * 0.5 : 0) + step * 0.5; x < w; x += step) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      const r = 2.1 * scale;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
  }

  // double gold frame
  ctx.strokeStyle = "rgba(255, 244, 208, 0.72)";
  ctx.lineWidth = 1.6 * scale;
  ctx.strokeRect(14 * scale, 14 * scale, w - 28 * scale, h - 28 * scale);
  ctx.strokeStyle = "rgba(94, 64, 18, 0.45)";
  ctx.lineWidth = 1 * scale;
  ctx.strokeRect(21 * scale, 21 * scale, w - 42 * scale, h - 42 * scale);

  // engraved label
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(70, 46, 12, 0.66)";
  ctx.font = `600 ${Math.round(27 * scale)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(title, w / 2, h / 2 - 10 * scale);
  ctx.fillStyle = "rgba(78, 52, 14, 0.62)";
  ctx.font = `600 ${Math.round(9.5 * scale)}px "Manrope", system-ui, sans-serif`;
  ctx.fillText(subtitle.split("").join("\u2009"), w / 2, h / 2 + 26 * scale);

  // four little corner diamonds
  ctx.fillStyle = "rgba(255, 245, 212, 0.85)";
  const m = 36 * scale;
  for (const [dx, dy] of [
    [m, m],
    [w - m, m],
    [m, h - m],
    [w - m, h - m],
  ]) {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4 * scale, -4 * scale, 8 * scale, 8 * scale);
    ctx.restore();
  }
}

function ScratchCard({ memory, index, visited, lang, onRevealed }: ScratchCardProps) {
  const c = COPY[lang];
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const doneRef = useRef(visited);
  const lastCheckRef = useRef(0);

  const [fading, setFading] = useState(visited);
  const [revealed, setRevealed] = useState(visited);
  const [pct, setPct] = useState(visited ? 100 : 0);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setRevealed(true);
    setPct(100);
    window.setTimeout(() => setFading(true), 20);
    onRevealed(index);
  }, [index, onRevealed]);

  const setup = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || doneRef.current) return;
    const rect = wrap.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    paintFoil(ctx, canvas.width, canvas.height, dpr, c.scratch.foil, c.scratch.foilSub);
    setPct(0);
    lastCheckRef.current = 0;
  }, [c.scratch.foil, c.scratch.foilSub]);

  useEffect(() => {
    if (visited) {
      doneRef.current = true;
      setRevealed(true);
      setFading(true);
      setPct(100);
      return;
    }
    const raf = window.requestAnimationFrame(() => setup());
    const wrap = wrapRef.current;
    let ro: ResizeObserver | undefined;
    if (wrap && typeof ResizeObserver !== "undefined") {
      let lastW = 0;
      let lastH = 0;
      ro = new ResizeObserver((entries) => {
        const box = entries[0]?.contentRect;
        if (!box) return;
        if (Math.abs(box.width - lastW) < 2 && Math.abs(box.height - lastH) < 2) return;
        lastW = box.width;
        lastH = box.height;
        if (!drawingRef.current && !doneRef.current) setup();
      });
      ro.observe(wrap);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [setup, visited]);

  const measure = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const { width, height } = canvas;
    if (!width || !height) return;
    const img = ctx.getImageData(0, 0, width, height).data;
    const step = 4 * 5; // sample every 5th pixel
    let total = 0;
    let clear = 0;
    for (let i = 3; i < img.length; i += step) {
      total++;
      if (img[i] < 40) clear++;
    }
    if (!total) return;
    const ratio = clear / total;
    setPct(Math.min(99, Math.round(ratio * 100)));
    if (ratio >= REVEAL_AT) finish();
  }, [finish]);

  const eraseTo = useCallback((x: number, y: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    const px = x * sx;
    const py = y * sy;
    const radius = 30 * sx;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,1)";
    const last = lastRef.current;
    if (last) {
      ctx.lineWidth = radius * 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(last.x * sx, last.y * sy);
      ctx.lineTo(px, py);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    lastRef.current = { x, y };
  }, []);

  const localPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (doneRef.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drawingRef.current = true;
    lastRef.current = null;
    const p = localPoint(event);
    eraseTo(p.x, p.y);
    lastRef.current = p;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || doneRef.current) return;
    event.preventDefault();
    const p = localPoint(event);
    eraseTo(p.x, p.y);
    const now = performance.now();
    if (now - lastCheckRef.current > 140) {
      lastCheckRef.current = now;
      measure();
    }
  };

  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    if (!doneRef.current) measure();
  };

  return (
    <>
      <div
        ref={wrapRef}
        className="photo-modal__imgwrap scratch"
        data-revealed={revealed ? "true" : "false"}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={memory.img}
          src={memory.img}
          alt={memory.title}
          className="photo-modal__img"
          draggable={false}
        />
        <div className="photo-modal__shade" aria-hidden="true" />

        <canvas
          ref={canvasRef}
          className={`scratch__canvas ${fading ? "is-fading" : ""}`}
          aria-label={c.scratch.aria}
          role="img"
          hidden={fading}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />

        <span className="photo-modal__stamp">
          Memory {String(index + 1).padStart(2, "0")}
        </span>
        <span className="photo-modal__corner photo-modal__corner--tl" aria-hidden="true" />
        <span className="photo-modal__corner photo-modal__corner--br" aria-hidden="true" />
      </div>

      <div className="scratch-meta" aria-live="polite">
        {revealed ? (
          <span className="scratch-meta__done">
            <i aria-hidden="true">✦</i> {c.scratch.revealed}
          </span>
        ) : (
          <>
            <span className="scratch-meta__hint">
              <i aria-hidden="true">✧</i> {c.scratch.hint}
            </span>
            <span className="scratch-meta__pct">
              {pct > 0
                ? fmt(c.scratch.progress, { p: pct })
                : c.scratch.auto}
            </span>
          </>
        )}
      </div>
    </>
  );
}
