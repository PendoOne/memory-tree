"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Billboard, Html, MeshTransmissionMaterial, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";

import { memories, type Language, type MemoryItem } from "@/lib/content";
import { COPY, fmt } from "@/lib/i18n";
import { makeGlowTexture } from "@/lib/textures";
import { onTreeSurface, TREE } from "@/lib/tree";

type TreeOrnamentsProps = {
  lang: Language;
  visited: number[];
  interactive: boolean;
  onSelect: (index: number) => void;
  mobile?: boolean;
  lowQuality?: boolean;
};

type OrnamentSpec = {
  angle: number;
  y: number;
  radius: number;
  offset: number;
};

/**
 * Ornaments climb the tree along a gentle helix on the camera-facing side:
 * bottom-left → top-right, one bauble per configured memory (max 8).
 */
function buildSpecs(total: number): OrnamentSpec[] {
  if (total <= 0) return [];
  return Array.from({ length: total }, (_, i) => {
    const t = total === 1 ? 0.5 : i / (total - 1);
    return {
      angle: THREE.MathUtils.lerp(-0.62, 0.62, t) + Math.sin(i * 2.1) * 0.07,
      y: THREE.MathUtils.lerp(TREE.baseY + 0.95, TREE.topY - 1.5, t),
      radius: THREE.MathUtils.lerp(0.31, 0.235, t),
      offset: 0.24,
    };
  });
}

const GOLD = "#D6AE61";
const GOLD_BRIGHT = "#F2D28E";

export default function TreeOrnaments({
  lang,
  visited,
  interactive,
  onSelect,
  mobile = false,
  lowQuality = false,
}: TreeOrnamentsProps) {
  const glowTexture = useMemo(() => makeGlowTexture(), []);
  const specs = useMemo(() => buildSpecs(memories.length), []);

  useEffect(() => {
    return () => {
      glowTexture.dispose();
      document.body.style.cursor = "";
    };
  }, [glowTexture]);

  return (
    <group>
      {memories.map((memory, index) => {
        const spec = specs[index];
        if (!spec) return null;
        const position = onTreeSurface(spec.angle, spec.y, spec.offset);
        return (
          <Ornament
            key={`${memory.title}-${index}`}
            index={index}
            total={memories.length}
            memory={memory}
            lang={lang}
            position={position}
            radius={spec.radius}
            side={spec.angle >= 0 ? 1 : -1}
            visited={visited.includes(index)}
            interactive={interactive}
            onSelect={onSelect}
            glowTexture={glowTexture}
            mobile={mobile}
            lowQuality={lowQuality}
          />
        );
      })}
    </group>
  );
}

type OrnamentProps = {
  index: number;
  total: number;
  memory: MemoryItem;
  lang: Language;
  position: [number, number, number];
  radius: number;
  side: number;
  visited: boolean;
  interactive: boolean;
  onSelect: (index: number) => void;
  glowTexture: THREE.Texture;
  mobile: boolean;
  lowQuality: boolean;
};

function Ornament({
  index,
  total,
  memory,
  lang,
  position,
  radius,
  side,
  visited,
  interactive,
  onSelect,
  glowTexture,
  mobile,
  lowQuality,
}: OrnamentProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const haloMat = useRef<THREE.MeshBasicMaterial>(null);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const phase = index * 1.73 + 0.4;
  const c = COPY[lang];
  const num = String(index + 1).padStart(2, "0");

  // Narrow / portrait desktops (tablets, split screens) do not have room for the
  // full-width beside-the-bauble labels: pull them closer and use the compact
  // pill style so the first ornament's title never runs off the left edge.
  const { width: viewW, height: viewH } = useThree((state) => state.size);
  const compact =
    !mobile && viewW > 820 && (viewW < 1180 || viewW / Math.max(viewH, 1) < 1.12);

  // Keep labels clear of the bauble: beside it on wide desktops, closer beside
  // it on narrow desktops, and a small numbered badge on phones.
  const labelX = mobile
    ? side * (radius + 0.42)
    : side * (radius + (compact ? 0.86 : 1.95));
  const labelY = compact ? -radius - 0.1 : -radius - 0.46;

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    gsap.to(body.scale, {
      x: hovered ? 1.1 : 1,
      y: hovered ? 1.1 : 1,
      z: hovered ? 1.1 : 1,
      duration: hovered ? 0.35 : 0.5,
      ease: hovered ? "power3.out" : "power2.out",
      overwrite: true,
    });
  }, [hovered]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const body = bodyRef.current;
    if (body) {
      body.position.y = Math.sin(t * 0.72 + phase) * 0.045;
      body.rotation.z = Math.sin(t * 0.5 + phase) * 0.055;
    }
    const targetHalo = (hovered || visited ? 0.7 : 0.26) + Math.sin(t * 1.6 + phase) * 0.07;
    if (haloMat.current) {
      haloMat.current.opacity = THREE.MathUtils.lerp(
        haloMat.current.opacity,
        targetHalo,
        0.08,
      );
    }
    if (glowMat.current) {
      glowMat.current.opacity = THREE.MathUtils.lerp(
        glowMat.current.opacity,
        hovered ? 0.5 : visited ? 0.24 : 0.13,
        0.07,
      );
      const s = 1 + Math.sin(t * 1.3 + phase) * 0.04;
      glowMat.current.color.lerp(new THREE.Color(hovered ? GOLD_BRIGHT : GOLD), 0.05);
      glowRef.current?.scale.setScalar(s);
    }
  });

  const enter = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    if (!interactive) return;
    setHovered(true);
    document.body.style.cursor = "pointer";
  };
  const leave = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    setHovered(false);
    document.body.style.cursor = "";
  };
  const select = (event?: { stopPropagation?: () => void }) => {
    event?.stopPropagation?.();
    if (!interactive) return;
    document.body.style.cursor = "";
    onSelect(index);
  };

  return (
    <group position={position}>
      <group ref={bodyRef}>
        {/* the memory photo floating inside the glass */}
        <Suspense fallback={null}>
          <OrnamentPhoto src={memory.img} radius={radius} accent={memory.accent ?? GOLD} />
        </Suspense>

        {/* glass bauble */}
        <mesh renderOrder={1}>
          <sphereGeometry args={[radius, mobile ? 32 : 48, mobile ? 24 : 36]} />
          <MeshTransmissionMaterial
            color="#bccfc3"
            transmission={1}
            thickness={radius * 1.6}
            roughness={0.035}
            ior={1.46}
            chromaticAberration={0.045}
            anisotropy={0.3}
            distortion={0.06}
            distortionScale={0.15}
            temporalDistortion={0.025}
            attenuationColor="#3f7058"
            attenuationDistance={1.5}
            envMapIntensity={0.4}
            samples={lowQuality ? 2 : 5}
            resolution={lowQuality ? 128 : 256}
            backside={!lowQuality}
          />
        </mesh>

        {/* tiny warm glints on the glass */}
        <mesh position={[radius * 0.3, radius * 0.5, radius * 0.62]}>
          <sphereGeometry args={[radius * 0.03, 8, 8]} />
          <meshBasicMaterial color="#FFE9BE" toneMapped={false} />
        </mesh>

        {/* cap, ring and hanging thread */}
        <mesh position={[0, radius + 0.03, 0]} castShadow>
          <cylinderGeometry args={[radius * 0.34, radius * 0.4, 0.11, 20]} />
          <meshStandardMaterial color={GOLD} metalness={1} roughness={0.24} />
        </mesh>
        <mesh position={[0, radius + 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.055, 0.016, 8, 24]} />
          <meshStandardMaterial color={GOLD} metalness={1} roughness={0.22} />
        </mesh>
        <mesh position={[0, radius + 0.62, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 1.0, 5]} />
          <meshStandardMaterial
            color="#b99758"
            metalness={0.8}
            roughness={0.35}
            transparent
            opacity={0.55}
          />
        </mesh>

        {/* facing halo ring + soft glow */}
        <mesh>
          <torusGeometry args={[radius + 0.11, 0.0085, 8, 64]} />
          <meshBasicMaterial
            ref={haloMat}
            color={hovered ? GOLD_BRIGHT : GOLD}
            transparent
            opacity={0.3}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
        <Billboard follow lockX={false} lockY={false} lockZ={false}>
          <mesh ref={glowRef} renderOrder={0}>
            <planeGeometry args={[radius * 5.4, radius * 5.4]} />
            <meshBasicMaterial
              ref={glowMat}
              map={glowTexture}
              color={GOLD}
              transparent
              opacity={0.2}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        </Billboard>

        {/* the light that warms the glass from behind */}
        <pointLight
          color={memory.accent ?? GOLD}
          intensity={hovered ? 3 : 0.9}
          distance={2.2}
          decay={2}
        />
      </group>

      {/* generous invisible hit area for fingers */}
      <mesh onClick={select} onPointerOver={enter} onPointerOut={leave}>
        <sphereGeometry args={[radius + 0.24, 20, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <Html
        center
        position={[labelX, labelY, 0.2]}
        zIndexRange={[18, 0]}
        style={{ pointerEvents: "none" }}
      >
        <button
          type="button"
          className={[
            "ornament-label",
            visited ? "is-visited" : "",
            hovered ? "is-hovered" : "",
            compact ? "is-compact" : "",
            side < 0 ? "is-left" : "is-right",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label={fmt(c.ornament.aria, { n: index + 1, title: memory.title })}
          disabled={!interactive}
          onClick={(event) => {
            event.stopPropagation();
            select();
          }}
          onPointerEnter={() => {
            if (interactive) setHovered(true);
          }}
          onPointerLeave={() => setHovered(false)}
        >
          <span className="ornament-label__num">{num}</span>
          <span className="ornament-label__text">{memory.title}</span>
          <span className="ornament-label__mark" aria-hidden="true">
            {visited ? "✦" : "＋"}
          </span>
        </button>
      </Html>
    </group>
  );
}

/** A small, warm-lit photograph framed in gold, seen through the glass. */
function OrnamentPhoto({
  src,
  radius,
  accent,
}: {
  src: string;
  radius: number;
  accent: string;
}) {
  const texture = useTexture(src);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
  }, [texture]);

  const r = radius * 0.62;

  return (
    <Billboard follow lockX={false} lockY={false} lockZ={false}>
      <mesh renderOrder={2}>
        <circleGeometry args={[r, 40]} />
        <meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh renderOrder={2} position={[0, 0, -0.002]}>
        <ringGeometry args={[r, r * 1.1, 44]} />
        <meshBasicMaterial color={accent} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </Billboard>
  );
}