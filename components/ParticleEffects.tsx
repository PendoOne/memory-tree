"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import type { AnimatedNumber } from "@/lib/types";
import { TREE } from "@/lib/tree";

type ParticleEffectsProps = {
  lightRef: AnimatedNumber;
  burstKey: number;
  resetKey: number;
  reduceMotion?: boolean;
};

const DUST_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;
  attribute float aPhase;
  attribute float aSize;
  attribute float aSpeed;
  attribute float aWarm;
  varying float vAlpha;
  varying float vWarm;

  void main() {
    float span = 9.8;
    float y = mod(position.y + 2.4 + uTime * aSpeed, span) - 2.4;
    vec3 p = vec3(
      position.x + sin(uTime * 0.14 + aPhase * 18.0) * 0.42,
      y,
      position.z + cos(uTime * 0.11 + aPhase * 21.0) * 0.38
    );
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float twinkle = 0.55 + 0.45 * sin(uTime * (0.55 + aSpeed * 2.4) + aPhase * 28.0);
    vAlpha = uOpacity * (0.35 + 0.65 * twinkle);
    vWarm = aWarm;
    gl_PointSize = aSize * uPixelRatio * (150.0 / max(-mv.z, 1.0)) * (0.75 + twinkle * 0.45);
    gl_Position = projectionMatrix * mv;
  }
`;

const DUST_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vAlpha;
  varying float vWarm;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    float halo = pow(smoothstep(1.0, 0.0, d), 2.4);
    float core = smoothstep(0.3, 0.0, d);
    vec3 color = mix(vec3(1.0, 0.84, 0.58), vec3(1.0, 0.58, 0.24), vWarm);
    float alpha = (halo * 0.5 + core * 1.15) * vAlpha;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(color * alpha * 1.25, alpha);
  }
`;

const BURST_VERTEX = /* glsl */ `
  uniform float uBurst;
  uniform float uTime;
  uniform float uPixelRatio;
  attribute vec3 aDir;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aSeed;
  attribute float aTint;
  varying float vAlpha;
  varying float vTint;

  void main() {
    float t = clamp(uBurst / 4.4, 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - t, 2.4);
    vec3 center = vec3(0.0, 5.78, 0.15);
    vec3 p = center + aDir * (aSpeed * ease);
    p.y -= t * t * 1.25;
    p.x += sin(aSeed * 42.0 + uTime * 1.4) * 0.18 * t;
    p.z += cos(aSeed * 31.0 + uTime * 1.1) * 0.14 * t;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float fadeIn = smoothstep(0.0, 0.035, t);
    float fadeOut = pow(1.0 - t, 1.35);
    vAlpha = fadeIn * fadeOut * step(0.0, uBurst);
    vTint = aTint;

    float flicker = 0.7 + 0.3 * sin(uTime * 6.0 + aSeed * 40.0);
    gl_PointSize = aSize * uPixelRatio * (720.0 / max(-mv.z, 1.0)) * (0.35 + vAlpha) * flicker;
    gl_Position = projectionMatrix * mv;
  }
`;

const BURST_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vAlpha;
  varying float vTint;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    float halo = pow(smoothstep(1.0, 0.0, d), 2.2);
    float core = smoothstep(0.22, 0.0, d);

    // Four-point sparkle
    float rayH = max(0.0, 1.0 - abs(uv.y) * 26.0) * max(0.0, 1.0 - abs(uv.x) * 2.2);
    float rayV = max(0.0, 1.0 - abs(uv.x) * 26.0) * max(0.0, 1.0 - abs(uv.y) * 2.2);
    float rays = (rayH + rayV) * 0.85;

    vec3 gold = vec3(1.0, 0.82, 0.5);
    vec3 cream = vec3(1.0, 0.95, 0.82);
    vec3 rose = vec3(0.95, 0.58, 0.45);
    vec3 color = vTint < 0.5 ? gold : (vTint < 0.82 ? cream : rose);

    float alpha = clamp(halo * 0.5 + core * 1.6 + rays, 0.0, 2.2) * vAlpha;
    if (alpha < 0.003 || vAlpha < 0.002) discard;
    gl_FragColor = vec4(color * alpha * 1.5, alpha);
  }
`;

export default function ParticleEffects({
  lightRef,
  burstKey,
  resetKey,
  reduceMotion = false,
}: ParticleEffectsProps) {
  const dustMaterial = useRef<THREE.ShaderMaterial>(null);
  const burstMaterial = useRef<THREE.ShaderMaterial>(null);
  const burstTime = useRef(-1);
  const lastBurstKey = useRef(burstKey);
  const size = useThree((s) => s.size);
  const dpr = Math.min(
    typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
    1.6,
  );

  const dustGeometry = useMemo(() => {
    const count = 280;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    const speeds = new Float32Array(count);
    const warms = new Float32Array(count);

    let seed = 2437;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      // A loose cloud around the tree, kept mostly in front of the far fog
      const a = rand() * Math.PI * 2;
      const radius = 1.0 + Math.pow(rand(), 0.7) * 8.5;
      positions[i * 3] = Math.cos(a) * radius * 1.15;
      positions[i * 3 + 1] = -2.2 + rand() * 9.6;
      positions[i * 3 + 2] = Math.sin(a) * radius * 0.65 - 0.6;
      phases[i] = rand();
      const isFirefly = rand() > 0.9;
      sizes[i] = isFirefly ? 0.8 + rand() * 0.45 : 0.18 + Math.pow(rand(), 2) * 0.44;
      speeds[i] = isFirefly ? 0.05 + rand() * 0.07 : 0.07 + rand() * 0.22;
      warms[i] = rand();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute("aWarm", new THREE.BufferAttribute(warms, 1));
    return geo;
  }, []);

  const burstGeometry = useMemo(() => {
    const count = 560;
    const positions = new Float32Array(count * 3);
    const dirs = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const tints = new Float32Array(count);

    let seed = 991;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      // Fibonacci sphere gives an even burst, then we flatten it a little in z.
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const dx = s * Math.cos(theta);
      const dy = u;
      const dz = s * Math.sin(theta) * 0.7;
      dirs[i * 3] = dx;
      dirs[i * 3 + 1] = dy * 0.8 + 0.22;
      dirs[i * 3 + 2] = dz + 0.22;

      speeds[i] = 1.6 + Math.pow(rand(), 0.65) * 5.6;
      sizes[i] = 0.35 + Math.pow(rand(), 1.6) * 1.55;
      seeds[i] = rand();
      const tint = rand();
      tints[i] = tint < 0.68 ? 0 : tint < 0.9 ? 1 : 2;
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 5.78;
      positions[i * 3 + 2] = 0.15;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aDir", new THREE.BufferAttribute(dirs, 3));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute("aTint", new THREE.BufferAttribute(tints, 1));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      dustGeometry.dispose();
      burstGeometry.dispose();
    };
  }, [dustGeometry, burstGeometry]);

  // Reset the experience: hide the burst.
  useEffect(() => {
    burstTime.current = -1;
    lastBurstKey.current = burstKey;
  }, [resetKey, burstKey]);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const light = lightRef.current.value;
    if (dustMaterial.current) {
      dustMaterial.current.uniforms.uTime.value = time;
      dustMaterial.current.uniforms.uOpacity.value =
        0.15 + Math.min(light, 2.2) * 0.3;
      dustMaterial.current.uniforms.uPixelRatio.value = dpr * (size.width < 700 ? 0.85 : 1);
    }

    if (burstKey !== lastBurstKey.current) {
      lastBurstKey.current = burstKey;
      burstTime.current = 0;
    }
    if (burstTime.current >= 0) {
      burstTime.current += delta * (reduceMotion ? 1.6 : 1);
    }
    if (burstMaterial.current) {
      burstMaterial.current.uniforms.uBurst.value = burstTime.current;
      burstMaterial.current.uniforms.uTime.value = time;
      burstMaterial.current.uniforms.uPixelRatio.value = dpr;
    }
  });

  return (
    <group>
      <points geometry={dustGeometry} frustumCulled={false} renderOrder={4}>
        <shaderMaterial
          ref={dustMaterial}
          vertexShader={DUST_VERTEX}
          fragmentShader={DUST_FRAGMENT}
          uniforms={{
            uTime: { value: 0 },
            uOpacity: { value: 0.2 },
            uPixelRatio: { value: 1 },
          }}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

      <points geometry={burstGeometry} frustumCulled={false} renderOrder={6}>
        <shaderMaterial
          ref={burstMaterial}
          vertexShader={BURST_VERTEX}
          fragmentShader={BURST_FRAGMENT}
          uniforms={{
            uBurst: { value: -1 },
            uTime: { value: 0 },
            uPixelRatio: { value: 1 },
          }}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}

/** Kept for reference by the scene: the star sits here. */
export const STAR_HEIGHT = TREE.topY + 0.42;