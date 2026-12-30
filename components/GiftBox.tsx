"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";

import { makeGlowTexture } from "@/lib/textures";
import { TREE } from "@/lib/tree";

type GiftLabels = {
  open: string;
  locked: string;
  ariaOpen: string;
  ariaLocked: string;
};

type GiftBoxProps = {
  interactive: boolean;
  locked: boolean;
  letterOpen: boolean;
  resetKey: number;
  labels: GiftLabels;
  onOpen: () => void;
  onLocked: () => void;
};

const GOLD = "#D6AE61";
const GOLD_BRIGHT = "#F2D28E";

export default function GiftBox({
  interactive,
  locked,
  letterOpen,
  resetKey,
  labels,
  onOpen,
  onLocked,
}: GiftBoxProps) {
  return (
    <>
      <MainGift
        interactive={interactive}
        locked={locked}
        letterOpen={letterOpen}
        resetKey={resetKey}
        labels={labels}
        onOpen={onOpen}
        onLocked={onLocked}
      />
      <MiniGift
        position={[-2.35, TREE.floorY, 1.62]}
        rotation={0.42}
        size={[0.8, 0.56, 0.8]}
        color="#14382c"
        ribbon="#C9A15B"
        delay={0.5}
      />
      <MiniGift
        position={[2.75, TREE.floorY, 0.95]}
        rotation={-0.5}
        size={[0.66, 0.5, 0.66]}
        color="#6c2d2a"
        ribbon="#D6AE61"
        delay={1.1}
      />
      <MiniGift
        position={[-1.55, TREE.floorY, 2.3]}
        rotation={0.2}
        size={[0.5, 0.4, 0.5]}
        color="#d8c8a4"
        ribbon="#8A493D"
        delay={1.7}
      />
    </>
  );
}

type MainGiftProps = {
  interactive: boolean;
  locked: boolean;
  letterOpen: boolean;
  resetKey: number;
  labels: GiftLabels;
  onOpen: () => void;
  onLocked: () => void;
};

function MainGift({
  interactive,
  locked,
  letterOpen,
  resetKey,
  labels,
  onOpen,
  onLocked,
}: MainGiftProps) {
  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const envelopeRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const glowLight = useRef<THREE.PointLight>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const [hovered, setHovered] = useState(false);
  const openedRef = useRef(false);
  const openingRef = useRef(false);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const prevLetterOpen = useRef(letterOpen);
  const glowTexture = useMemo(() => makeGlowTexture(), []);

  useEffect(() => {
    return () => {
      glowTexture.dispose();
      tlRef.current?.kill();
    };
  }, [glowTexture]);

  // Hover lift
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    gsap.to(root.scale, {
      x: hovered ? 1.045 : 1,
      y: hovered ? 1.045 : 1,
      z: hovered ? 1.045 : 1,
      duration: 0.4,
      ease: "power2.out",
      overwrite: true,
    });
  }, [hovered]);

  // Close the lid once the letter modal is dismissed.
  useEffect(() => {
    const wasOpen = prevLetterOpen.current;
    prevLetterOpen.current = letterOpen;
    if (wasOpen && !letterOpen && openedRef.current) {
      closeBox();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letterOpen]);

  // Reset the whole box when the journey restarts.
  useEffect(() => {
    tlRef.current?.kill();
    openingRef.current = false;
    openedRef.current = false;
    if (lidRef.current) {
      lidRef.current.position.set(0, 0.72, 0);
      lidRef.current.rotation.set(0, 0, 0);
    }
    if (envelopeRef.current) {
      envelopeRef.current.position.set(0, 0.4, 0.02);
      envelopeRef.current.rotation.set(0, 0, 0);
    }
    if (glowMat.current) glowMat.current.opacity = 0;
    if (glowRef.current) glowRef.current.scale.setScalar(0.4);
    if (glowLight.current) glowLight.current.intensity = 0;
  }, [resetKey]);

  const openBox = () => {
    if (!interactive) return;
    if (locked) {
      onLocked();
      return;
    }
    if (openedRef.current || openingRef.current) return;
    const lid = lidRef.current;
    const envelope = envelopeRef.current;
    if (!lid || !envelope) return;

    openingRef.current = true;
    openedRef.current = true;
    document.body.style.cursor = "";

    tlRef.current?.kill();
    const tl = gsap.timeline();
    tlRef.current = tl;

    // Lid pops and tilts off in a soft arc.
    tl.to(
      lid.position,
      { y: 1.62, x: 0.48, z: 0.18, duration: 0.85, ease: "power2.out" },
      0,
    )
      .to(
        lid.rotation,
        { x: -0.58, z: 0.46, y: 0.2, duration: 0.85, ease: "power2.out" },
        0,
      )
      .to(
        lid.scale,
        { x: 1.03, y: 1.03, z: 1.03, duration: 0.35, ease: "power1.out" },
        0.1,
      )
      .to(
        glowMat.current,
        { opacity: 0.85, duration: 0.55, ease: "power2.out" },
        0,
      )
      .to(
        glowRef.current?.scale ?? {},
        {
          x: 1.35,
          y: 2.1,
          z: 1,
          duration: 0.7,
          ease: "power2.out",
        },
        0.05,
      )
      .to(
        glowLight.current,
        { intensity: 48, duration: 0.6, ease: "power2.out" },
        0,
      )
      // The letter floats up from inside the box.
      .to(
        envelope.position,
        { y: 1.5, z: 0.12, duration: 0.9, ease: "back.out(1.3)" },
        0.5,
      )
      .to(
        envelope.rotation,
        { x: -0.12, z: -0.05, y: 0.1, duration: 0.9, ease: "power2.out" },
        0.5,
      )
      .to(
        envelope.scale,
        { x: 1.12, y: 1.12, z: 1.12, duration: 0.55, ease: "power2.out" },
        0.5,
      )
      .to(
        glowMat.current,
        { opacity: 0.38, duration: 0.7, ease: "sine.inOut" },
        1.05,
      )
      .add(() => {
        onOpen();
      }, 1.28);
  };

  const closeBox = () => {
    const lid = lidRef.current;
    const envelope = envelopeRef.current;
    if (!lid || !envelope) return;

    tlRef.current?.kill();
    const tl = gsap.timeline({
      onComplete: () => {
        openedRef.current = false;
        openingRef.current = false;
      },
    });
    tlRef.current = tl;

    tl.to(
      envelope.position,
      { y: 0.4, z: 0.02, duration: 0.5, ease: "power2.in" },
      0,
    )
      .to(envelope.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: "power2.in" }, 0)
      .to(envelope.rotation, { x: 0, y: 0, z: 0, duration: 0.45 }, 0)
      .to(
        lid.position,
        { y: 0.72, x: 0, z: 0, duration: 0.65, ease: "power3.inOut" },
        0.18,
      )
      .to(
        lid.rotation,
        { x: 0, y: 0, z: 0, duration: 0.65, ease: "power3.inOut" },
        0.18,
      )
      .to(
        glowMat.current,
        { opacity: 0.08, duration: 0.5, ease: "power2.out" },
        0.2,
      )
      .to(
        glowLight.current,
        { intensity: 5, duration: 0.5, ease: "power2.out" },
        0.2,
      );
  };

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringMat.current && ringRef.current) {
      const active = interactive && !locked && !openedRef.current;
      const target = active ? 0.32 + Math.sin(t * 2.1) * 0.16 : 0;
      ringMat.current.opacity = THREE.MathUtils.lerp(ringMat.current.opacity, target, 0.08);
      const s = 1 + Math.sin(t * 1.4) * 0.035;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  const handleClick = (event?: ThreeEvent<MouseEvent>) => {
    event?.stopPropagation();
    openBox();
  };
  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (!interactive || locked || openedRef.current) return;
    setHovered(true);
    document.body.style.cursor = "pointer";
  };
  const handleOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(false);
    document.body.style.cursor = "";
  };

  return (
    <group position={[1.86, TREE.floorY, 1.72]} rotation={[0, -0.34, 0]} scale={0.94}>
      <group
        ref={rootRef}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        {/* box body */}
        <mesh position={[0, 0.37, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.04, 0.74, 0.94]} />
          <meshPhysicalMaterial
            color="#6f2d2a"
            roughness={0.42}
            metalness={0.16}
            clearcoat={0.55}
            clearcoatRoughness={0.28}
            sheen={0.6}
            sheenColor="#c4866c"
          />
        </mesh>

        {/* ribbon wrapped around the body */}
        <mesh position={[0, 0.37, 0]}>
          <boxGeometry args={[0.15, 0.75, 0.955]} />
          <meshStandardMaterial
            color={GOLD}
            metalness={1}
            roughness={0.24}
            emissive="#2b1c06"
            emissiveIntensity={0.35}
          />
        </mesh>
        <mesh position={[0, 0.37, 0]}>
          <boxGeometry args={[1.055, 0.75, 0.15]} />
          <meshStandardMaterial
            color={GOLD}
            metalness={1}
            roughness={0.24}
            emissive="#2b1c06"
            emissiveIntensity={0.35}
          />
        </mesh>

        {/* inner golden light + glow sheet, hidden while closed */}
        <mesh ref={glowRef} position={[0, 1.35, 0.06]} scale={0.4}>
          <planeGeometry args={[2.4, 2.4]} />
          <meshBasicMaterial
            ref={glowMat}
            map={glowTexture}
            color="#FFD58A"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
        <pointLight
          ref={glowLight}
          position={[0, 0.95, 0.2]}
          color="#FFC778"
          intensity={0}
          distance={5.5}
          decay={2}
        />

        {/* the letter, asleep inside until the lid opens */}
        <group ref={envelopeRef} position={[0, 0.4, 0.02]} scale={1}>
          <mesh castShadow>
            <boxGeometry args={[0.62, 0.42, 0.035]} />
            <meshStandardMaterial
              color="#F1E4C6"
              roughness={0.75}
              metalness={0.05}
              emissive="#3d2c10"
              emissiveIntensity={0.22}
            />
          </mesh>
          {/* envelope flap */}
          <mesh position={[0, 0.105, 0.023]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.295, 0.295, 0.012]} />
            <meshStandardMaterial color="#E6D4AF" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.02, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.025, 24]} />
            <meshStandardMaterial
              color="#7d2f2c"
              roughness={0.35}
              metalness={0.15}
              emissive="#3a0f0c"
              emissiveIntensity={0.4}
            />
          </mesh>
          <mesh position={[0, 0.02, 0.048]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.035, 0.009, 8, 20]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.25} />
          </mesh>
        </group>

        {/* lid, bow and lid ribbon */}
        <group ref={lidRef} position={[0, 0.72, 0]}>
          <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.15, 1.0]} />
            <meshPhysicalMaterial
              color="#7c312d"
              roughness={0.4}
              metalness={0.18}
              clearcoat={0.6}
              clearcoatRoughness={0.25}
              sheen={0.6}
              sheenColor="#c4866c"
            />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <boxGeometry args={[0.15, 0.158, 1.012]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <boxGeometry args={[1.112, 0.158, 0.15]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.24} />
          </mesh>

          {/* bow loops */}
          <group position={[0, 0.17, 0]}>
            <mesh position={[-0.17, 0.13, 0.02]} rotation={[0.1, -0.3, 0.42]}>
              <torusGeometry args={[0.17, 0.05, 10, 28]} />
              <meshStandardMaterial color={GOLD} metalness={1} roughness={0.22} />
            </mesh>
            <mesh position={[0.17, 0.13, 0.02]} rotation={[0.1, 0.3, -0.42]}>
              <torusGeometry args={[0.17, 0.05, 10, 28]} />
              <meshStandardMaterial color={GOLD} metalness={1} roughness={0.22} />
            </mesh>
            <mesh position={[-0.16, 0.11, -0.1]} rotation={[1.25, 0.1, 0.5]}>
              <torusGeometry args={[0.15, 0.042, 10, 26]} />
              <meshStandardMaterial color={GOLD} metalness={1} roughness={0.26} />
            </mesh>
            <mesh position={[0.16, 0.11, -0.1]} rotation={[1.25, -0.1, -0.5]}>
              <torusGeometry args={[0.15, 0.042, 10, 26]} />
              <meshStandardMaterial color={GOLD} metalness={1} roughness={0.26} />
            </mesh>
            {/* knot */}
            <mesh position={[0, 0.1, 0.04]}>
              <sphereGeometry args={[0.085, 20, 16]} />
              <meshStandardMaterial color={GOLD_BRIGHT} metalness={1} roughness={0.2} />
            </mesh>
            {/* ribbon tails */}
            <mesh position={[-0.1, 0.02, 0.2]} rotation={[0.7, 0.1, 0.25]}>
              <boxGeometry args={[0.11, 0.42, 0.018]} />
              <meshStandardMaterial color={GOLD} metalness={0.95} roughness={0.28} />
            </mesh>
            <mesh position={[0.11, 0.0, 0.2]} rotation={[0.7, -0.1, -0.32]}>
              <boxGeometry args={[0.11, 0.38, 0.018]} />
              <meshStandardMaterial color={GOLD} metalness={0.95} roughness={0.28} />
            </mesh>
          </group>
        </group>

        {/* invisible generous hit volume */}
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[1.5, 1.7, 1.45]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* soft invitation ring on the snow */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.92, 0.98, 72]} />
        <meshBasicMaterial
          ref={ringMat}
          color={GOLD_BRIGHT}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <Html
        center
        position={[0, 1.95, 0.1]}
        zIndexRange={[18, 0]}
        style={{ pointerEvents: "none" }}
      >
        <button
          type="button"
          className={[
            "gift-label",
            hovered && !locked ? "is-hovered" : "",
            locked ? "is-locked" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ opacity: interactive ? 1 : 0, pointerEvents: interactive ? "auto" : "none" }}
          disabled={!interactive}
          onClick={(event) => {
            event.stopPropagation();
            if (locked) {
              onLocked();
              return;
            }
            openBox();
          }}
          onPointerEnter={() => {
            if (interactive && !locked) setHovered(true);
          }}
          onPointerLeave={() => setHovered(false)}
          aria-label={locked ? labels.ariaLocked : labels.ariaOpen}
        >
          <span className="gift-label__icon" aria-hidden="true">
            {locked ? "✦" : "✦"}
          </span>
          <span>{locked ? labels.locked : labels.open}</span>
        </button>
      </Html>
    </group>
  );
}

type MiniGiftProps = {
  position: [number, number, number];
  rotation: number;
  size: [number, number, number];
  color: string;
  ribbon: string;
  delay: number;
};

function MiniGift({ position, rotation, size, color, ribbon, delay }: MiniGiftProps) {
  const [w, h, d] = size;
  const ribbonW = Math.max(w, d) * 0.16;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, h * 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h * 0.76, d]} />
        <meshPhysicalMaterial
          color={color}
          roughness={0.46}
          metalness={0.12}
          clearcoat={0.35}
          clearcoatRoughness={0.35}
        />
      </mesh>
      <mesh position={[0, h * 0.38, 0]}>
        <boxGeometry args={[ribbonW, h * 0.77, d + 0.015]} />
        <meshStandardMaterial color={ribbon} metalness={0.95} roughness={0.26} />
      </mesh>
      <mesh position={[0, h * 0.38, 0]}>
        <boxGeometry args={[w + 0.015, h * 0.77, ribbonW]} />
        <meshStandardMaterial color={ribbon} metalness={0.95} roughness={0.26} />
      </mesh>
      <mesh position={[0, h * 0.8, 0]} castShadow>
        <boxGeometry args={[w + 0.05, h * 0.12, d + 0.05]} />
        <meshPhysicalMaterial
          color={color}
          roughness={0.44}
          metalness={0.12}
          clearcoat={0.35}
          clearcoatRoughness={0.35}
        />
      </mesh>
      <mesh position={[0, h * 0.8, 0]}>
        <boxGeometry args={[ribbonW, h * 0.125, d + 0.06]} />
        <meshStandardMaterial color={ribbon} metalness={0.95} roughness={0.26} />
      </mesh>
      <mesh position={[0, h * 0.8, 0]}>
        <boxGeometry args={[w + 0.06, h * 0.125, ribbonW]} />
        <meshStandardMaterial color={ribbon} metalness={0.95} roughness={0.26} />
      </mesh>
      <group position={[0, h * 0.9, 0]} rotation={[0, delay, 0]}>
        <mesh position={[-w * 0.14, 0.07, 0]} rotation={[0, 0, 0.55]}>
          <torusGeometry args={[w * 0.16, 0.028, 8, 20]} />
          <meshStandardMaterial color={ribbon} metalness={0.95} roughness={0.26} />
        </mesh>
        <mesh position={[w * 0.14, 0.07, 0]} rotation={[0, 0, -0.55]}>
          <torusGeometry args={[w * 0.16, 0.028, 8, 20]} />
          <meshStandardMaterial color={ribbon} metalness={0.95} roughness={0.26} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.055, 14, 12]} />
          <meshStandardMaterial color={ribbon} metalness={0.95} roughness={0.24} />
        </mesh>
      </group>
    </group>
  );
}