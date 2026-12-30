"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Billboard, Html, MeshTransmissionMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";

import { content } from "@/lib/content";
import { makeGlowTexture } from "@/lib/textures";
import { onTreeSurface } from "@/lib/tree";

type TreeOrnamentsProps = {
  visited: number[];
  interactive: boolean;
  onSelect: (index: number) => void;
  mobile?: boolean;
};

type OrnamentSpec = {
  angle: number;
  y: number;
  radius: number;
  offset: number;
};

// Laid out in a gentle zig-zag so each one catches the light on its own.
const SPECS: OrnamentSpec[] = [
  { angle: -0.64, y: 0.15, radius: 0.32, offset: 0.24 },
  { angle: 0.58, y: 0.9, radius: 0.28, offset: 0.25 },
  { angle: -0.3, y: 2.05, radius: 0.29, offset: 0.25 },
  { angle: 0.44, y: 2.9, radius: 0.25, offset: 0.24 },
];

// The top-right bauble's label sits beside it so it never covers the one below.
const LABEL_OFFSETS: Array<[number, number, number]> = [
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
  [1.0, 0.05, 0.2],
];

const GOLD = "#D6AE61";
const GOLD_BRIGHT = "#F2D28E";

export default function TreeOrnaments({
  visited,
  interactive,
  onSelect,
  mobile = false,
}: TreeOrnamentsProps) {
  const photos = content.photos.slice(0, SPECS.length);
  const glowTexture = useMemo(() => makeGlowTexture(), []);

  useEffect(() => {
    return () => {
      glowTexture.dispose();
      document.body.style.cursor = "";
    };
  }, [glowTexture]);

  return (
    <group>
      {photos.map((photo, index) => {
        const spec = SPECS[index];
        const position = onTreeSurface(spec.angle, spec.y, spec.offset);
        return (
          <Ornament
            key={photo.id}
            index={index}
            position={position}
            radius={spec.radius}
            accent={photo.accent}
            title={photo.title}
            visited={visited.includes(index)}
            interactive={interactive}
            onSelect={onSelect}
            glowTexture={glowTexture}
            mobile={mobile}
            labelOffset={LABEL_OFFSETS[index]}
          />
        );
      })}
    </group>
  );
}

type OrnamentProps = {
  index: number;
  position: [number, number, number];
  radius: number;
  accent: string;
  title: string;
  visited: boolean;
  interactive: boolean;
  onSelect: (index: number) => void;
  glowTexture: THREE.Texture;
  mobile: boolean;
  labelOffset: [number, number, number];
};

function Ornament({
  index,
  position,
  radius,
  accent,
  title,
  visited,
  interactive,
  onSelect,
  glowTexture,
  mobile,
  labelOffset,
}: OrnamentProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const haloMat = useRef<THREE.MeshBasicMaterial>(null);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const emberMat = useRef<THREE.MeshStandardMaterial>(null);
  const [hovered, setHovered] = useState(false);
  const phase = index * 1.73 + 0.4;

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
      body.rotation.y = Math.sin(t * 0.36 + phase * 0.7) * 0.16;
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
        hovered ? 0.5 : visited ? 0.22 : 0.13,
        0.07,
      );
      const s = 1 + Math.sin(t * 1.3 + phase) * 0.04;
      glowMat.current.color.lerp(new THREE.Color(hovered ? GOLD_BRIGHT : GOLD), 0.05);
      glowRef.current?.scale.setScalar(s);
    }
    if (emberMat.current) {
      emberMat.current.emissiveIntensity = 1.2 + Math.sin(t * 2.1 + phase) * 0.35;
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
            samples={mobile ? 2 : 5}
            resolution={mobile ? 128 : 256}
            backside={!mobile}
          />
        </mesh>

        {/* the memory ember drifting inside */}
        <mesh position={[0, -radius * 0.08, 0]}>
          <icosahedronGeometry args={[radius * 0.18, 1]} />
          <meshStandardMaterial
            ref={emberMat}
            color={accent}
            emissive={accent}
            emissiveIntensity={1.4}
            roughness={0.4}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[radius * 0.16, radius * 0.2, radius * 0.1]}>
          <sphereGeometry args={[radius * 0.035, 8, 8]} />
          <meshBasicMaterial color={GOLD_BRIGHT} toneMapped={false} />
        </mesh>
        <mesh position={[-radius * 0.14, radius * 0.3, -radius * 0.06]}>
          <sphereGeometry args={[radius * 0.028, 8, 8]} />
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
          color={GOLD}
          intensity={hovered ? 3 : 0.9}
          distance={2.2}
          decay={2}
        />
      </group>

      {/* generous invisible hit area for fingers */}
      <mesh
        onClick={select}
        onPointerOver={enter}
        onPointerOut={leave}
      >
        <sphereGeometry args={[radius + 0.24, 20, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <Html
        center
        position={[labelOffset[0], -radius - 0.5 + labelOffset[1], labelOffset[2]]}
        zIndexRange={[18, 0]}
        style={{ pointerEvents: "none" }}
      >
        <button
          type="button"
          className={[
            "ornament-label",
            visited ? "is-visited" : "",
            hovered ? "is-hovered" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label={`Open memory ${index + 1}: ${title}`}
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
          <span className="ornament-label__num">0{index + 1}</span>
          <span className="ornament-label__text">{title}</span>
          <span className="ornament-label__mark" aria-hidden="true">
            {visited ? "✦" : "＋"}
          </span>
        </button>
      </Html>
    </group>
  );
}