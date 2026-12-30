"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";

import BirthdayEnding from "@/components/BirthdayEnding";
import Hud from "@/components/Hud";
import IntroOverlay from "@/components/IntroOverlay";
import LetterModal from "@/components/LetterModal";
import LockScreen from "@/components/LockScreen";
import PhotoViewer from "@/components/PhotoViewer";
import WishModal from "@/components/WishModal";
import {
  CONFIG,
  defaultLang,
  fillTemplate,
  getFinalMessage,
  getLetter,
  memories,
  photoCount,
  type Language,
} from "@/lib/content";
import { COPY, fmt } from "@/lib/i18n";
import { buildWishCard, downloadBlob } from "@/lib/shareCard";
import type { ModalState, Stage } from "@/lib/types";
import { useAmbientAudio } from "@/lib/useAmbientAudio";

const MemoryTree = dynamic(() => import("@/components/MemoryTree"), {
  ssr: false,
  loading: () => null,
});

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl"),
    );
  } catch {
    return false;
  }
}

/** Resolve CONFIG.unlockTime → timestamp, or null when there is no lock. */
function resolveUnlockTime(): number | null {
  const raw = (CONFIG.unlockTime || "").trim();
  if (!raw) return null;
  const ts = Date.parse(raw);
  if (!Number.isFinite(ts)) return null;
  return ts > Date.now() ? ts : null;
}

export default function BirthdayExperience() {
  const [stage, setStage] = useState<Stage>("intro");
  const [lang, setLang] = useState<Language>(defaultLang);
  const [modal, setModal] = useState<ModalState>(null);
  const [visited, setVisited] = useState<number[]>([]);
  const [letterRead, setLetterRead] = useState(false);
  const [wishDone, setWishDone] = useState(false);
  const [wishText, setWishText] = useState("");
  const [starLit, setStarLit] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [shared, setShared] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  /** undefined = still resolving the unlock schedule on the client */
  const [lockAt, setLockAt] = useState<number | null | undefined>(undefined);
  const [hint, setHint] = useState<{ id: number; text: string } | null>(null);
  const [flying, setFlying] = useState<{ id: number; text: string } | null>(null);

  const stageRef = useRef<Stage>("intro");
  const starLitRef = useRef(false);
  const wishDoneRef = useRef(false);
  const timers = useRef<number[]>([]);
  const hintTimer = useRef<number | null>(null);
  const shareBusyRef = useRef(false);
  const { start: startAudio, stop: stopAudio, chime } = useAmbientAudio();

  const mobile = useMediaQuery("(max-width: 820px)");
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const c = COPY[lang];
  const letter = getLetter();

  useEffect(() => {
    setWebgl(supportsWebGL());
    setLockAt(resolveUnlockTime());
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  const addTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current = timers.current.filter((t) => t !== id);
      fn();
    }, ms);
    timers.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (hintTimer.current) window.clearTimeout(hintTimer.current);
    };
  }, [clearTimers]);

  const showHint = useCallback((text: string) => {
    setHint({ id: Date.now(), text });
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(null), 2800);
  }, []);

  /* ------------------------------ Stage flow ------------------------------ */

  const begin = useCallback(() => {
    if (stageRef.current !== "intro") return;
    stageRef.current = "awakening";
    setStage("awakening");
    // Background music only starts after this explicit user gesture.
    if (soundOn) startAudio();
    addTimer(
      () => {
        stageRef.current = "exploring";
        setStage("exploring");
        chime([392, 587.33, 880], 0.04);
      },
      reduceMotion ? 1300 : 5200,
    );
  }, [addTimer, chime, reduceMotion, soundOn, startAudio]);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      if (next) {
        startAudio();
        chime([659.25, 987.77], 0.035);
      } else {
        stopAudio();
      }
      return next;
    });
  }, [chime, startAudio, stopAudio]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === "zh" ? "en" : "zh"));
  }, []);

  const replay = useCallback(() => {
    clearTimers();
    stageRef.current = "intro";
    starLitRef.current = false;
    wishDoneRef.current = false;
    setStage("intro");
    setModal(null);
    setVisited([]);
    setLetterRead(false);
    setWishDone(false);
    setWishText("");
    setStarLit(false);
    setShared(false);
    setHint(null);
    setFlying(null);
    setResetKey((key) => key + 1);
    chime([392, 587.33], 0.03);
  }, [chime, clearTimers]);

  /* ------------------------------ Memories ------------------------------- */

  const openPhoto = useCallback(
    (index: number) => {
      if (stageRef.current !== "exploring" || starLitRef.current) return;
      if (index < 0 || index >= photoCount) return;
      setModal({ type: "photo", index });
      chime([659.25, 880], 0.035);
    },
    [chime],
  );

  const selectPhoto = useCallback(
    (index: number) => {
      if (index < 0 || index >= photoCount) return;
      setModal({ type: "photo", index });
    },
    [],
  );

  const stepPhoto = useCallback(
    (direction: number) => {
      if (!modal || modal.type !== "photo") return;
      selectPhoto((modal.index + direction + photoCount) % photoCount);
    },
    [modal, photoCount, selectPhoto],
  );

  const markVisited = useCallback(
    (index: number) => {
      setVisited((prev) => {
        if (prev.includes(index)) return prev;
        const next = [...prev, index];
        return next;
      });
      chime([659.25, 987.77], 0.04);
    },
    [chime],
  );

  /* -------------------------------- Gift --------------------------------- */

  const handleGiftOpen = useCallback(() => {
    if (stageRef.current !== "exploring" || starLitRef.current) return;
    setLetterRead(true);
    setModal({ type: "letter" });
    chime([523.25, 659.25, 783.99, 1046.5], 0.05);
  }, [chime]);

  const handleGiftLocked = useCallback(() => {
    showHint(c.hints.memoriesFirst);
  }, [c.hints.memoriesFirst, showHint]);

  const handleLetterClose = useCallback(() => {
    if (!wishDoneRef.current) {
      setModal({ type: "wish" });
      chime([783.99, 987.77], 0.035);
    } else {
      setModal(null);
    }
  }, [chime]);

  /* -------------------------------- Wish --------------------------------- */

  const triggerStarLight = useCallback(() => {
    if (stageRef.current !== "exploring" || starLitRef.current) return;
    starLitRef.current = true;
    setStarLit(true);
    setBurstKey((key) => key + 1);
    chime([587.33, 739.99, 880, 1174.66, 1479.98], 0.07);

    addTimer(
      () => {
        stageRef.current = "finale";
        setStage("finale");
        setModal({ type: "ending" });
        chime([523.25, 659.25, 783.99, 1046.5, 1318.51], 0.05);
      },
      reduceMotion ? 900 : 2500,
    );
  }, [addTimer, chime, reduceMotion]);

  const handleWishArrived = useCallback(() => {
    if (stageRef.current !== "exploring" || wishDoneRef.current) return;
    wishDoneRef.current = true;
    setWishDone(true);
    setFlying(null);
    triggerStarLight();
  }, [triggerStarLight]);

  const submitWish = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean || wishDoneRef.current) return;
      if (stageRef.current !== "exploring" || starLitRef.current) return;
      setWishText(clean);
      setModal(null);
      setFlying({ id: Date.now(), text: clean });
      chime([587.33, 739.99, 987.77, 1174.66], 0.06);
    },
    [chime],
  );

  const handleWishClose = useCallback(() => setModal(null), []);

  /* -------------------------------- Star --------------------------------- */

  const handleStarLight = useCallback(() => {
    if (stageRef.current !== "exploring" || starLitRef.current) return;
    if (wishDoneRef.current) {
      triggerStarLight();
      return;
    }
    // The star only lights through a wish: open the wish box for it.
    setModal({ type: "wish" });
  }, [triggerStarLight]);

  const handleStarLocked = useCallback(() => {
    showHint(c.hints.letterFirst);
  }, [c.hints.letterFirst, showHint]);

  /* -------------------------------- Share -------------------------------- */

  const handleShare = useCallback(() => {
    if (shareBusyRef.current) return;
    shareBusyRef.current = true;
    const isTouch =
      navigator.maxTouchPoints > 0 &&
      /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const filename = `Memory-Tree-${CONFIG.name.replace(/[^\w-]+/g, "-") || "wish"}.png`;
    const shareTitle = fmt(COPY[lang].ending.shareTitle, { name: CONFIG.name });
    const shareText = fmt(COPY[lang].ending.shareText, { name: CONFIG.name });

    const markShared = () => {
      setShared(true);
      addTimer(() => setShared(false), 3600);
    };

    const run = async () => {
      try {
        const sceneCanvas = document.querySelector<HTMLCanvasElement>(
          ".scene-layer canvas",
        );
        const blob = await buildWishCard(sceneCanvas, lang);
        const file = new File([blob], filename, { type: "image/png" });

        const canShareFiles =
          isTouch &&
          typeof navigator.share === "function" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] });

        if (canShareFiles) {
          try {
            await navigator.share({ files: [file], title: shareTitle, text: shareText });
          } catch (error) {
            if ((error as DOMException)?.name === "AbortError") return;
            downloadBlob(blob, filename);
          }
        } else {
          downloadBlob(blob, filename);
        }
        markShared();
      } catch {
        try {
          await navigator.clipboard?.writeText(window.location.href);
          markShared();
        } catch {
          /* nothing else we can do quietly */
        }
      } finally {
        shareBusyRef.current = false;
      }
    };
    void run();
  }, [addTimer, lang]);

  /* ------------------------------ Warm images ---------------------------- */

  useEffect(() => {
    if (stage !== "exploring") return;
    const timer = window.setTimeout(() => {
      memories.forEach((memory) => {
        const img = new Image();
        img.src = memory.img;
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [stage]);

  /* ------------------------------- Rendering ----------------------------- */

  if (lockAt === undefined) {
    return (
      <main className="app-root">
        <div className="lock-resolving" aria-hidden="true" />
      </main>
    );
  }

  if (lockAt !== null) {
    return (
      <LockScreen
        lang={lang}
        unlockAt={lockAt}
        onToggleLang={toggleLang}
        onUnlocked={() => setLockAt(null)}
      />
    );
  }

  const giftLocked = visited.length < photoCount;
  const starLocked = !letterRead;

  return (
    <main className="app-root">
      <div className="scene-layer" aria-label="Interactive 3D Memory Tree">
        {webgl === true && (
          <MemoryTree
            stage={stage}
            lang={lang}
            visited={visited}
            resetKey={resetKey}
            burstKey={burstKey}
            mobile={mobile}
            reduceMotion={reduceMotion}
            letterOpen={modal?.type === "letter"}
            starLit={starLit}
            giftLocked={giftLocked}
            starLocked={starLocked}
            giftLabels={{
              open: c.gift.open,
              locked: c.gift.locked,
              ariaOpen: c.gift.ariaOpen,
              ariaLocked: c.gift.ariaLocked,
            }}
            starLabel={c.star.label}
            starLockedLabel={c.star.locked}
            starAria={c.star.aria}
            onOrnamentSelect={openPhoto}
            onGiftOpen={handleGiftOpen}
            onGiftLocked={handleGiftLocked}
            onStarLight={handleStarLight}
            onStarLocked={handleStarLocked}
            onSceneReady={() => setSceneReady(true)}
          />
        )}
      </div>

      <div className="scene-vignette" aria-hidden="true" />
      <div className="scene-grain" aria-hidden="true" />

      <Hud
        stage={stage}
        lang={lang}
        visitedCount={visited.length}
        letterRead={letterRead}
        wishDone={wishDone}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        onToggleLang={toggleLang}
        onReplay={replay}
      />

      <AnimatePresence>
        {stage === "intro" && webgl !== false && (
          <IntroOverlay key="intro" lang={lang} onBegin={begin} />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {modal?.type === "photo" && memories[modal.index] && (
          <PhotoViewer
            key={`photo-${modal.index}`}
            memory={memories[modal.index]}
            index={modal.index}
            total={photoCount}
            visited={visited.includes(modal.index)}
            lang={lang}
            onClose={() => setModal(null)}
            onPrev={() => stepPhoto(-1)}
            onNext={() => stepPhoto(1)}
            onSelect={selectPhoto}
            onRevealed={markVisited}
          />
        )}

        {modal?.type === "letter" && (
          <LetterModal key="letter" letter={letter} lang={lang} onClose={handleLetterClose} />
        )}

        {modal?.type === "wish" && (
          <WishModal
            key="wish"
            lang={lang}
            initialWish={wishText}
            onSubmit={submitWish}
            onClose={handleWishClose}
          />
        )}

        {modal?.type === "ending" && stage === "finale" && (
          <BirthdayEnding
            key="ending"
            lang={lang}
            shared={shared}
            onShare={handleShare}
            onReplay={replay}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {hint && (
          <motion.div
            key={hint.id}
            className="hint-toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, transition: { duration: 0.25 } }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="hint-toast__mark" aria-hidden="true">
              ✦
            </span>
            {hint.text}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {flying && (
          <FlyingWish
            key={flying.id}
            text={flying.text}
            label={c.flying}
            onDone={handleWishArrived}
          />
        )}
      </AnimatePresence>

      <span className="sr-only" aria-live="polite">
        {stage === "exploring"
          ? `${c.hud.guide} ${visited.length}/${photoCount}`
          : ""}
      </span>

      <div className={`scene-loading ${sceneReady ? "is-hidden" : ""}`} aria-hidden={sceneReady}>
        <div className="scene-loading__inner">
          <span className="scene-loading__star" aria-hidden="true">
            ✦
          </span>
          <p className="scene-loading__script">Memory Tree</p>
          <p className="scene-loading__text">{c.loading}</p>
        </div>
      </div>

      {webgl === false && (
        <div className="webgl-fallback" role="alert">
          <div className="webgl-fallback__card">
            <p className="modal-eyebrow">Memory Tree</p>
            <h2>{c.webgl.title}</h2>
            <p>{c.webgl.body}</p>
            <blockquote>
              “{getFinalMessage()}”
              <cite>{fmt(c.ending.signoff, { from: CONFIG.from })}</cite>
            </blockquote>
          </div>
        </div>
      )}
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/*                         Wish flying up to the star                         */
/* -------------------------------------------------------------------------- */

function FlyingWish({
  text,
  label,
  onDone,
}: {
  text: string;
  label: string;
  onDone: () => void;
}) {
  const doneRef = useRef(false);
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  // Safety net in case the animation callback is skipped on a slow device.
  useEffect(() => {
    const id = window.setTimeout(finish, 2400);
    return () => window.clearTimeout(id);
  }, [finish]);

  return (
    <div className="flying-wish" role="status" aria-live="polite">
      <motion.p
        className="flying-wish__text"
        initial={{ opacity: 0, y: 0, scale: 1 }}
        animate={{ opacity: [0, 1, 1, 0.35], y: "-42vh", scale: 0.42 }}
        transition={{ duration: 1.7, times: [0, 0.14, 0.62, 1], ease: [0.3, 0.1, 0.3, 1] }}
        onAnimationComplete={finish}
      >
        <span aria-hidden="true">✦</span> {text}
      </motion.p>
      <motion.span
        className="flying-wish__label"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.9, times: [0, 0.2, 0.75, 1] }}
      >
        {label}
      </motion.span>
    </div>
  );
}