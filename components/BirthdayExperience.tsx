"use client";

import dynamic from "next/dynamic";
import { AnimatePresence } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";

import BirthdayEnding from "@/components/BirthdayEnding";
import Hud from "@/components/Hud";
import IntroOverlay from "@/components/IntroOverlay";
import LetterModal from "@/components/LetterModal";
import PhotoViewer from "@/components/PhotoViewer";
import { content, fillTemplate, photoCount } from "@/lib/content";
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

export default function BirthdayExperience() {
  const [stage, setStage] = useState<Stage>("intro");
  const [modal, setModal] = useState<ModalState>(null);
  const [visited, setVisited] = useState<number[]>([]);
  const [letterRead, setLetterRead] = useState(false);
  const [starLit, setStarLit] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [shared, setShared] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [webgl, setWebgl] = useState<boolean | null>(null);

  const stageRef = useRef<Stage>("intro");
  const starLitRef = useRef(false);
  const timers = useRef<number[]>([]);
  const { start: startAudio, stop: stopAudio, chime } = useAmbientAudio();

  const mobile = useMediaQuery("(max-width: 820px)");
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    setWebgl(supportsWebGL());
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
    return () => clearTimers();
  }, [clearTimers]);

  /* ------------------------------ Stage flow ------------------------------ */

  const begin = useCallback(() => {
    if (stageRef.current !== "intro") return;
    stageRef.current = "awakening";
    setStage("awakening");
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

  const replay = useCallback(() => {
    clearTimers();
    stageRef.current = "intro";
    starLitRef.current = false;
    setStage("intro");
    setModal(null);
    setVisited([]);
    setLetterRead(false);
    setStarLit(false);
    setShared(false);
    setResetKey((key) => key + 1);
    chime([392, 587.33], 0.03);
  }, [chime, clearTimers]);

  /* ------------------------------ Memories ------------------------------- */

  const selectPhoto = useCallback(
    (index: number) => {
      if (index < 0 || index >= photoCount) return;
      setVisited((prev) => (prev.includes(index) ? prev : [...prev, index]));
      setModal({ type: "photo", index });
      chime([783.99, 1046.5], 0.032);
    },
    [chime],
  );

  const openPhoto = useCallback(
    (index: number) => {
      if (stageRef.current !== "exploring" || starLitRef.current) return;
      selectPhoto(index);
    },
    [selectPhoto],
  );

  const stepPhoto = useCallback(
    (direction: number) => {
      if (!modal || modal.type !== "photo") return;
      selectPhoto((modal.index + direction + photoCount) % photoCount);
    },
    [modal, selectPhoto],
  );

  const closeModal = useCallback(() => setModal(null), []);

  /* -------------------------------- Gift --------------------------------- */

  const handleGiftOpen = useCallback(() => {
    setLetterRead(true);
    setModal({ type: "letter" });
    chime([523.25, 659.25, 783.99, 1046.5], 0.05);
  }, [chime]);

  /* -------------------------------- Star --------------------------------- */

  const handleStarLight = useCallback(() => {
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

  /* -------------------------------- Share -------------------------------- */

  const sharingRef = useRef(false);
  const handleShare = useCallback(() => {
    if (sharingRef.current) return;
    sharingRef.current = true;
    const isTouch =
      navigator.maxTouchPoints > 0 &&
      /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const filename = `Memory-Tree-${content.recipient.name.replace(/[^\w-]+/g, "-") || "wish"}.png`;
    const shareTitle = `${content.site.title} — a birthday wish for ${content.recipient.name}`;
    const shareText = fillTemplate(content.ending.greeting);

    const markShared = () => {
      setShared(true);
      addTimer(() => setShared(false), 3600);
    };

    const run = async () => {
      try {
        // Paint a keepsake card from the lit scene + the birthday words.
        const sceneCanvas = document.querySelector<HTMLCanvasElement>(
          ".scene-layer canvas",
        );
        const blob = await buildWishCard(sceneCanvas, content);
        const file = new File([blob], filename, { type: "image/png" });

        // On phones, hand the image to the system share sheet when possible
        // (lets the guest save it to Photos or send it straight away).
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
          // Desktop (and browsers without file sharing): save the PNG to the device.
          downloadBlob(blob, filename);
        }
        markShared();
      } catch {
        // Last resort if the image could not be painted: copy the page link.
        try {
          await navigator.clipboard?.writeText(window.location.href);
          markShared();
        } catch {
          /* nothing else we can do quietly */
        }
      } finally {
        sharingRef.current = false;
      }
    };
    void run();
  }, [addTimer]);

  /* ------------------------------ Warm images ---------------------------- */

  useEffect(() => {
    if (stage !== "exploring") return;
    const timer = window.setTimeout(() => {
      content.photos.forEach((photo) => {
        const img = new Image();
        img.src = photo.src;
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [stage]);

  const guideVisible = stage === "exploring" && !starLit;

  return (
    <main className="app-root">
      <div className="scene-layer" aria-label="Interactive 3D Memory Tree">
        {webgl === true && (
          <MemoryTree
            stage={stage}
            visited={visited}
            resetKey={resetKey}
            burstKey={burstKey}
            mobile={mobile}
            reduceMotion={reduceMotion}
            letterOpen={modal?.type === "letter"}
            starLit={starLit}
            onOrnamentSelect={openPhoto}
            onGiftOpen={handleGiftOpen}
            onStarLight={handleStarLight}
            onSceneReady={() => setSceneReady(true)}
          />
        )}
      </div>

      <div className="scene-vignette" aria-hidden="true" />
      <div className="scene-grain" aria-hidden="true" />

      {stage !== "finale" && (
        <Hud
          stage={stage}
          visitedCount={visited.length}
          letterRead={letterRead}
          starLit={starLit}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onReplay={replay}
        />
      )}

      <AnimatePresence>
        {stage === "intro" && webgl !== false && (
          <IntroOverlay key="intro" onBegin={begin} />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {modal?.type === "photo" && (
          <PhotoViewer
            key={`photo-${modal.index}`}
            photo={content.photos[modal.index]}
            index={modal.index}
            total={photoCount}
            visited={visited}
            onClose={closeModal}
            onPrev={() => stepPhoto(-1)}
            onNext={() => stepPhoto(1)}
            onSelect={selectPhoto}
          />
        )}

        {modal?.type === "letter" && (
          <LetterModal key="letter" letter={content.letter} onClose={closeModal} />
        )}

        {modal?.type === "ending" && stage === "finale" && (
          <BirthdayEnding
            key="ending"
            shared={shared}
            onShare={handleShare}
            onReplay={replay}
          />
        )}
      </AnimatePresence>

      {/* keeps the HUD guide from flashing during finale, referenced for clarity */}
      <span className="sr-only" aria-live="polite">
        {guideVisible
          ? `${content.guide.line} ${visited.length} of ${photoCount} memories discovered.`
          : ""}
      </span>

      <div className={`scene-loading ${sceneReady ? "is-hidden" : ""}`} aria-hidden={sceneReady}>
        <div className="scene-loading__inner">
          <span className="scene-loading__star" aria-hidden="true">
            ✦
          </span>
          <p className="scene-loading__script">Memory Tree</p>
          <p className="scene-loading__text">Lighting the lanterns…</p>
        </div>
      </div>

      {webgl === false && (
        <div className="webgl-fallback" role="alert">
          <div className="webgl-fallback__card">
            <p className="modal-eyebrow">Memory Tree</p>
            <h2>A little magic is waiting for you…</h2>
            <p>
              This birthday card blooms in 3D, and your browser has WebGL turned off.
              Open it in a recent version of Chrome, Safari, Edge or Firefox with
              hardware acceleration enabled to step inside.
            </p>
            <blockquote>
              “{fillTemplate(content.ending.message)}”
              <cite>{fillTemplate(content.ending.signoff)}</cite>
            </blockquote>
          </div>
        </div>
      )}
    </main>
  );
}