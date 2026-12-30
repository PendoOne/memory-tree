"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Billboard, Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";

import { makeStarFlareTexture } from "@/lib/textures";
import { TREE } from "@/lib/tree";

type GoldenStarProps = {
  interactive: boolean;
  locked: boolean;
  lit: boolean;
  resetKey: number;
  label: string;
  ariaLabel: string;
  onLight: () => void;
  onLocked: () => void;
};

const STAR_Y = TREE.topY + 0.38;
const GOLD = "#D6AE61";
const GOLD_BRIGHT = "#F2D28E";

export default function GoldenStar({
  interactive,
  locked,
  lit,
  resetKey,
  label,
  ariaLabel,
  onLight,
  onLocked,
}: GoldenStarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const starMat = useRef<THREE.MeshStandardMaterial>(null);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const glow = useRef({ value: 0 });
  const [hovered, setHovered] = useState(false);
  const haloTexture = useMemo(() => makeStarFlareTexture(), []);

  const starGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const outer = 0.5;
    const inner = 0.215;
    const points = 5;
    for (let i = 0; i < points * 2; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / points;
      const radius = i % 2 === 0 ? outer : inner;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 3,
      steps: 1,
      curveSegments: 2,
    });
    geometry.center();
    geometry.computeVertexNormals();
    return geometry;
  }, []);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
      haloTexture.dispose();
      gsap.killTweensOf(glow.current);
      document.body.style.cursor = "";
    };
  }, [starGeometry, haloTexture]);

  // Ignite / dim the star.
  useEffect(() => {
    gsap.killTweensOf(glow.current);
    if (lit) {
      gsap.to(glow.current, {
        value: 1,
        duration: 2.5,
        ease: "power2.inOut",
        overwrite: true,
      });
    } else {
      gsap.to(glow.current, {
        value: 0,
        duration: resetKey > 0 ? 0.7 : 0.01,
        ease: "power2.out",
        overwrite: true,
      });
    }
  }, [lit, resetKey]);

  // Hover swell.
  useEffect(() => {
    const star = starRef.current;
    if (!star || lit) return;
    gsap.to(star.scale, {
      x: hovered ? 1.13 : 1,
      y: hovered ? 1.13 : 1,
      z: hovered ? 1.13 : 1,
      duration: 0.4,
      ease: "power2.out",
      overwrite: true,
    });
  }, [hovered, lit]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const g = glow.current.value;

    if (groupRef.current) {
      groupRef.current.position.y = STAR_Y + Math.sin(t * 0.9) * 0.055 + g * 0.12;
      groupRef.current.rotation.y = Math.sin(t * 0.42) * 0.32;
      groupRef.current.rotation.z = Math.sin(t * 0.33 + 0.6) * 0.055;
    }
    const pulse = 1 + Math.sin(t * 2.1) * 0.035 * g;
    if (starRef.current) {
      const s = (1 + g * 0.18 + Math.sin(t * 1.3) * 0.018) * pulse;
      starRef.current.scale.setScalar(s);
    }
    if (starMat.current) {
      starMat.current.emissiveIntensity = 0.06 + g * 3.4 + Math.sin(t * 1.9) * 0.15 * g;
      starMat.current.color.lerpColors(
        new THREE.Color("#4a3618"),
        new THREE.Color("#ffe2a0"),
        g,
      );
      starMat.current.roughness = 0.44 - g * 0.2;
      starMat.current.metalness = 0.55 + g * 0.4;
      starMat.current.envMapIntensity = 0.5 + g * 1.1;
    }
    if (glowMat.current) {
      glowMat.current.opacity = Math.pow(g, 1.3) * (0.24 + Math.sin(t * 1.7) * 0.025);
    }
    if (glowRef.current) {
      const s = 0.45 + g * 0.42 + Math.sin(t * 1.4) * 0.015 * g;
      glowRef.current.scale.setScalar(s);
    }
    if (lightRef.current) {
      lightRef.current.intensity = g * 72 * (0.92 + Math.sin(t * 2.3) * 0.08);
    }
    if (ringRef.current && ringMat.current) {
      const p = Math.min(g, 1);
      const ringSize = 0.45 + p * 1.65;
      ringRef.current.scale.setScalar(ringSize);
      ringMat.current.opacity = Math.sin(p * Math.PI) * 0.75;
    }
    // Gentle glint at rest so the star reads as the goal without being lit.
    if (glowMat.current && g < 0.02 && starMat.current) {
      starMat.current.emissiveIntensity = 0.07 + Math.sin(t * 1.5) * 0.025;
    }
  });

  const handleClick = (event?: ThreeEvent<MouseEvent>) => {
    event?.stopPropagation();
    if (!interactive || lit) return;
    document.body.style.cursor = "";
    if (locked) {
      onLocked();
      return;
    }
    onLight();
  };
  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (!interactive || lit || locked) return;
    setHovered(true);
    document.body.style.cursor = "pointer";
  };
  const handleOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(false);
    document.body.style.cursor = "";
  };

  return (
    <group ref={groupRef} position={[0, STAR_Y, 0.06]}>
      {/* small gold ferrule joining the star to the tree top */}
      <mesh position={[0, -0.5, 0]}>
        <cylinderGeometry args={[0.045, 0.08, 0.32, 12]} />
        <meshStandardMaterial color={GOLD} metalness={1} roughness={0.28} />
      </mesh>

      <mesh
        ref={starRef}
        geometry={starGeometry}
        castShadow
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <meshStandardMaterial
          ref={starMat}
          color="#4a3618"
          emissive="#ffac3e"
          emissiveIntensity={0.07}
          metalness={0.55}
          roughness={0.44}
          envMapIntensity={0.5}
        />
      </mesh>

      {/* generous invisible click target */}
      <mesh onClick={handleClick} onPointerOver={handleOver} onPointerOut={handleOut}>
        <sphereGeometry args={[0.78, 16, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <pointLight
        ref={lightRef}
        color="#FFC67A"
        intensity={0}
        distance={20}
        decay={2}
        position={[0, 0.1, 0.5]}
      />

      {/* billboard flare that blooms when the star wakes */}
      <Billboard follow lockX={false} lockY={false} lockZ={false}>
        <mesh ref={glowRef} scale={0.55} renderOrder={7}>
          <planeGeometry args={[3.0, 3.0]} />
          <meshBasicMaterial
            ref={glowMat}
            map={haloTexture}
            color="#FFE3A8"
            transparent
            opacity={0}
            depthWrite={false}
            depthTest={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </Billboard>

      {/* expanding wish-ring during ignition */}
      <mesh ref={ringRef} renderOrder={6}>
        <torusGeometry args={[1, 0.012, 8, 80]} />
        <meshBasicMaterial
          ref={ringMat}
          color={GOLD_BRIGHT}
          transparent
          opacity={0}
          depthWrite={false}
          depthTest={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <Html
        center
        position={[1.18, 0.16, 0.2]}
        zIndexRange={[18, 0]}
        style={{ pointerEvents: "none" }}
      >
        <button
          type="button"
          className={[
            "star-label",
            hovered && !locked ? "is-hovered" : "",
            locked ? "is-locked" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{
            opacity: interactive && !lit ? 1 : 0,
            pointerEvents: interactive && !lit ? "auto" : "none",
          }}
          disabled={!interactive || lit}
          onClick={(event) => {
            event.stopPropagation();
            handleClick();
          }}
          onPointerEnter={() => {
            if (interactive && !lit && !locked) setHovered(true);
          }}
          onPointerLeave={() => setHovered(false)}
          aria-label={ariaLabel}
        >
          <span className="star-label__spark" aria-hidden="true">
            {locked ? "✧" : "✦"}
          </span>
          {label}
        </button>
      </Html>
    </group>
  );
}