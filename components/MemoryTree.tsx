"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import {
  Bloom,
  DepthOfField,
  EffectComposer,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import gsap from "gsap";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import GiftBox from "@/components/GiftBox";
import GoldenStar from "@/components/GoldenStar";
import ParticleEffects from "@/components/ParticleEffects";
import TreeOrnaments from "@/components/TreeOrnaments";
import {
  makeFrostTexture,
  makeGlowTexture,
  makeMistTexture,
} from "@/lib/textures";
import {
  TREE,
  foliageRadiusAt,
  seededRandom,
  treeRadiusAt,
} from "@/lib/tree";
import type { Language } from "@/lib/content";
import type { AnimatedNumber, Stage } from "@/lib/types";

export type GiftLabels = {
  open: string;
  locked: string;
  ariaOpen: string;
  ariaLocked: string;
};

type MemoryTreeProps = {
  stage: Stage;
  lang: Language;
  visited: number[];
  resetKey: number;
  burstKey: number;
  mobile: boolean;
  reduceMotion: boolean;
  letterOpen: boolean;
  starLit: boolean;
  giftLocked: boolean;
  starLocked: boolean;
  giftLabels: GiftLabels;
  starLabel: string;
  starLockedLabel: string;
  starAria: string;
  onOrnamentSelect: (index: number) => void;
  onGiftOpen: () => void;
  onGiftLocked: () => void;
  onStarLight: () => void;
  onStarLocked: () => void;
  onSceneReady?: () => void;
};

export default function MemoryTree({
  stage,
  lang,
  visited,
  resetKey,
  burstKey,
  mobile,
  reduceMotion,
  letterOpen,
  starLit,
  giftLocked,
  starLocked,
  giftLabels,
  starLabel,
  starLockedLabel,
  starAria,
  onOrnamentSelect,
  onGiftOpen,
  onGiftLocked,
  onStarLight,
  onStarLocked,
  onSceneReady,
}: MemoryTreeProps) {
  const [softwareGL, setSoftwareGL] = useState(false);

  // Tweens should always finish in real time, even on a slow frame.
  useEffect(() => {
    gsap.ticker.lagSmoothing(0);
  }, []);

  return (
    <Canvas
      shadows
      dpr={[1, softwareGL ? 1 : mobile ? 1.3 : 1.65]}
      gl={{
        antialias: true,
        alpha: false,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      }}
      camera={{ fov: 36, near: 0.1, far: 90, position: [0, 2.6, 14.3] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        try {
          const ctx = gl.getContext();
          const ext = ctx.getExtension("WEBGL_debug_renderer_info");
          const renderer = ext
            ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL))
            : "";
          // Software rasterisers (VMs, remote desktops, headless checks) get a
          // lighter post-processing stack so the scene stays interactive.
          if (/swiftshader|llvmpipe|softpipe|software/i.test(renderer)) {
            setSoftwareGL(true);
          }
        } catch {
          // Renderer detection is optional.
        }
        onSceneReady?.();
      }}
    >
      <Scene
        stage={stage}
        lang={lang}
        visited={visited}
        resetKey={resetKey}
        burstKey={burstKey}
        mobile={mobile}
        reduceMotion={reduceMotion}
        letterOpen={letterOpen}
        starLit={starLit}
        giftLocked={giftLocked}
        starLocked={starLocked}
        giftLabels={giftLabels}
        starLabel={starLabel}
        starLockedLabel={starLockedLabel}
        starAria={starAria}
        lowQuality={mobile || softwareGL}
        onOrnamentSelect={onOrnamentSelect}
        onGiftOpen={onGiftOpen}
        onGiftLocked={onGiftLocked}
        onStarLight={onStarLight}
        onStarLocked={onStarLocked}
      />
    </Canvas>
  );
}

type SceneProps = Omit<MemoryTreeProps, "onSceneReady"> & { lowQuality: boolean };

function Scene({
  stage,
  lang,
  visited,
  resetKey,
  burstKey,
  mobile,
  reduceMotion,
  letterOpen,
  starLit,
  giftLocked,
  starLocked,
  giftLabels,
  starLabel,
  starLockedLabel,
  starAria,
  lowQuality,
  onOrnamentSelect,
  onGiftOpen,
  onGiftLocked,
  onStarLight,
  onStarLocked,
}: SceneProps) {
  const interactive = stage === "exploring" && !starLit;
  const lightRef = useRef({ value: stage === "intro" ? 0.04 : 0.04 });

  useEffect(() => {
    const target =
      stage === "intro" ? 0.04 : stage === "finale" ? 2.3 : stage === "awakening" ? 1 : 1;
    const duration =
      stage === "intro" ? 1.2 : stage === "finale" ? 2.2 : stage === "awakening" ? 4.2 : 1.6;
    gsap.to(lightRef.current, {
      value: target,
      duration: reduceMotion ? Math.min(duration, 0.8) : duration,
      ease: "power2.inOut",
      overwrite: true,
    });
  }, [stage, reduceMotion]);

  const bloomIntensity =
    stage === "intro" ? 0.55 : stage === "awakening" ? 1.0 : stage === "finale" ? 1.25 : 0.95;

  

  return (
    <>
      <color attach="background" args={["#04100c"]} />
      <fogExp2 attach="fog" args={["#06130e", 0.026]} />

      <CameraRig stage={stage} mobile={mobile} reduceMotion={reduceMotion} />
      <Lighting lightRef={lightRef} lowQuality={lowQuality} />

      <Environment resolution={lowQuality ? 64 : 128} frames={1}>
        <color attach="background" args={["#030806"]} />
        <Lightformer
          form="ring"
          color="#FFD9A6"
          intensity={3.4}
          position={[0, 6, -2]}
          scale={5}
        />
        <Lightformer
          form="rect"
          color="#D9A45F"
          intensity={2.0}
          position={[-7, 2, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[7, 9, 1]}
        />
        <Lightformer
          form="rect"
          color="#EBCB91"
          intensity={2.2}
          position={[7, 2, 2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[7, 9, 1]}
        />
        <Lightformer
          form="circle"
          color="#4D7A62"
          intensity={0.9}
          position={[0, 9, 4]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={7}
        />
      </Environment>

      <Ground stage={stage} lightRef={lightRef} mobile={mobile} />
      <BackgroundForest mobile={lowQuality} />
      <TreeModel />
      <Ribbon />
      <StringLights lightRef={lightRef} mobile={lowQuality} />

      <TreeOrnaments
        lang={lang}
        visited={visited}
        interactive={interactive}
        onSelect={onOrnamentSelect}
        mobile={mobile}
        lowQuality={lowQuality}
      />

      <GiftBox
        interactive={interactive}
        locked={giftLocked}
        letterOpen={letterOpen}
        resetKey={resetKey}
        labels={giftLabels}
        onOpen={onGiftOpen}
        onLocked={onGiftLocked}
      />

      <GoldenStar
        interactive={interactive}
        locked={starLocked}
        lit={starLit}
        resetKey={resetKey}
        label={starLocked ? starLockedLabel : starLabel}
        ariaLabel={starAria}
        onLight={onStarLight}
        onLocked={onStarLocked}
      />

      <ParticleEffects
        lightRef={lightRef}
        burstKey={burstKey}
        resetKey={resetKey}
        reduceMotion={reduceMotion}
      />

      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom
          mipmapBlur
          intensity={bloomIntensity}
          luminanceThreshold={0.72}
          luminanceSmoothing={0.3}
          radius={0.78}
        />
        {!lowQuality && (
          <DepthOfField
            target={[0, 1.3, 0]}
            focalLength={0.035}
            bokehScale={2.0}
            height={480}
          />
        )}
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette eskil={false} offset={0.2} darkness={0.6} />
      </EffectComposer>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Camera                                    */
/* -------------------------------------------------------------------------- */

function baseDistanceFor(width: number, height: number) {
  const aspect = width / Math.max(height, 1);
  if (aspect < 0.72) return 18.9; // phones, portrait
  if (aspect < 1.1) return 16.2; // tablets, portrait
  return 14.8;
}

function CameraRig({
  stage,
  mobile,
  reduceMotion,
}: {
  stage: Stage;
  mobile: boolean;
  reduceMotion: boolean;
}) {
  const { camera, size, pointer } = useThree();
  const base = useMemo(() => baseDistanceFor(size.width, size.height), [size.width, size.height]);

  const state = useRef({
    dist: base + 0.7,
    baseX: 0,
    baseY: 2.72,
    targetX: 0,
    targetY: 1.82,
    smoothX: 0,
    smoothY: 0,
    lookX: 0,
    lookY: 1.82,
    lookZ: 0,
  });

  useEffect(() => {
    const wide = size.width / Math.max(size.height, 1) >= 1.1;
    const s = state.current;
    const fov = (camera as THREE.PerspectiveCamera).fov;

    let dist = base;
    let baseX = 0;
    let targetX = 0;

    if (stage === "intro") {
      dist = base + (wide ? 0.75 : 0.6);
    } else if (stage === "finale") {
      dist = base - (wide && !mobile ? 0.45 : 1.2);
      if (wide && !mobile) {
        // Slide the tree to the left so the final words have room on the right.
        baseX = 0.4;
        targetX = 1.42;
      }
    }

    // Look high enough that the star always has breathing room above it.
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * base;
    const targetY =
      THREE.MathUtils.clamp(TREE.topY + 1.12 - halfHeight, 1.45, 2.25) -
      (stage === "finale" ? 0.06 : 0);
    const baseY = targetY + (wide ? 0.9 : 0.86) - (stage === "finale" ? 0.12 : 0);

    gsap.to(s, {
      dist,
      baseX,
      baseY,
      targetX,
      targetY,
      duration: reduceMotion ? 0.5 : stage === "awakening" ? 4.4 : stage === "finale" ? 2.6 : 1.8,
      ease: "power2.inOut",
      overwrite: "auto",
    });
  }, [stage, base, size.width, size.height, mobile, reduceMotion, camera]);

  useFrame((_, delta) => {
    const s = state.current;
    const k = 1 - Math.exp(-delta * 2.2);
    const px = reduceMotion || mobile ? 0 : pointer.x;
    const py = reduceMotion || mobile ? 0 : pointer.y;
    s.smoothX += (px - s.smoothX) * (1 - Math.exp(-delta * 1.6));
    s.smoothY += (py - s.smoothY) * (1 - Math.exp(-delta * 1.6));

    camera.position.x += (s.baseX + s.smoothX * 0.85 - camera.position.x) * k;
    camera.position.y += (s.baseY + s.smoothY * 0.38 - camera.position.y) * k;
    camera.position.z += (s.dist - camera.position.z) * k;

    s.lookX += (s.targetX + s.smoothX * 0.12 - s.lookX) * k;
    s.lookY += (s.targetY + s.smoothY * 0.08 - s.lookY) * k;
    camera.lookAt(s.lookX, s.lookY, s.lookZ);
  });

  return null;
}

/* -------------------------------------------------------------------------- */
/*                                  Lighting                                  */
/* -------------------------------------------------------------------------- */

function Lighting({
  lightRef,
  lowQuality,
}: {
  lightRef: AnimatedNumber;
  lowQuality: boolean;
}) {
  const keyRef = useRef<THREE.SpotLight>(null);
  const fillRef = useRef<THREE.SpotLight>(null);
  const frontRef = useRef<THREE.PointLight>(null);
  const innerRef = useRef<THREE.PointLight>(null);
  const ambRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);

  useFrame(() => {
    const l = lightRef.current.value;
    const clamped = Math.min(l, 2.3);
    if (keyRef.current) keyRef.current.intensity = 42 + 640 * l;
    if (fillRef.current) fillRef.current.intensity = 12 + 190 * l;
    if (frontRef.current) frontRef.current.intensity = 5 + 46 * l;
    if (innerRef.current) innerRef.current.intensity = 3 + 58 * l;
    if (ambRef.current) ambRef.current.intensity = 0.14 + 0.2 * clamped;
    if (hemiRef.current) hemiRef.current.intensity = 0.08 + 0.18 * clamped;
  });

  const shadowSize = lowQuality ? 512 : 1024;

  return (
    <>
      <ambientLight ref={ambRef} color="#9AB5A3" intensity={0.16} />
      <hemisphereLight ref={hemiRef} args={["#A9C3B3", "#120F0A", 0.1]} />

      {/* warm key light from front-right, casting the real shadows */}
      <spotLight
        ref={keyRef}
        position={[6.2, 8.6, 8.2]}
        angle={0.62}
        penumbra={1}
        color="#FFD3A0"
        intensity={28}
        distance={36}
        decay={2}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-bias={-0.0005}
        shadow-normalBias={0.035}
        shadow-camera-near={1}
        shadow-camera-far={34}
      />
      {/* amber rim from the left */}
      <spotLight
        ref={fillRef}
        position={[-6.8, 4.6, 5.6]}
        angle={0.78}
        penumbra={1}
        color="#F2B170"
        intensity={8}
        distance={30}
        decay={2}
      />
      {/* soft fill so the front of the tree stays readable */}
      <pointLight
        ref={frontRef}
        position={[0, 1.4, 6.4]}
        color="#FFD7A3"
        intensity={3}
        distance={18}
        decay={2}
      />
      {/* light glowing from inside the branches */}
      <pointLight
        ref={innerRef}
        position={[0, 0.5, 0.5]}
        color="#FFB65F"
        intensity={2}
        distance={8}
        decay={2}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Ground                                   */
/* -------------------------------------------------------------------------- */

function Ground({
  stage,
  lightRef,
  mobile,
}: {
  stage: Stage;
  lightRef: AnimatedNumber;
  mobile: boolean;
}) {
  const frostTexture = useMemo(() => makeFrostTexture(), []);
  const glowTexture = useMemo(() => makeGlowTexture(), []);
  const mistTexture = useMemo(() => makeMistTexture(), []);
  const poolMat = useRef<THREE.MeshBasicMaterial>(null);
  const mistRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const l = lightRef.current.value;
    if (poolMat.current) {
      poolMat.current.opacity = 0.1 + Math.min(l, 2.2) * 0.3;
    }
    mistRefs.current.forEach((mist, i) => {
      if (!mist) return;
      mist.rotation.z += delta * (i % 2 === 0 ? 0.012 : -0.009);
      mist.position.x = Math.sin(t * 0.1 + i * 1.7) * 0.9;
    });
  });

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, TREE.floorY, 0]}
        receiveShadow
      >
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial
          map={frostTexture}
          roughness={0.7}
          metalness={0.28}
          envMapIntensity={0.55}
        />
      </mesh>

      {/* warm pool of light on the snow around the tree */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, TREE.floorY + 0.012, 0.8]}
        renderOrder={1}
      >
        <planeGeometry args={[14, 9]} />
        <meshBasicMaterial
          ref={poolMat}
          map={glowTexture}
          color="#FFC57A"
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* low drifting mist sheets */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            mistRefs.current[i] = el;
          }}
          rotation={[-Math.PI / 2, 0, i * 0.8]}
          position={[i === 1 ? 0.6 : -0.4, TREE.floorY + 0.16 + i * 0.16, 0.6 - i * 0.5]}
          renderOrder={2}
        >
          <planeGeometry args={[13 + i * 2, 5.4 + i * 0.5]} />
          <meshBasicMaterial
            map={mistTexture}
            color="#A6C1AD"
            transparent
            opacity={stage === "intro" ? 0.22 : mobile ? 0.16 : 0.2}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Background forest                             */
/* -------------------------------------------------------------------------- */

function BackgroundForest({ mobile }: { mobile: boolean }) {
  const forest = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const layer = (radius: number, height: number, y: number) => {
      const g = new THREE.ConeGeometry(radius, height, 7, 2, false);
      g.translate(0, y, 0);
      return g;
    };
    parts.push(layer(0.5, 0.52, 0.26), layer(0.4, 0.48, 0.48), layer(0.29, 0.44, 0.7));
    const geometry = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    if (!geometry) return null;

    const count = mobile ? 32 : 52;
    const material = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      fog: true,
      toneMapped: true,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    const rand = seededRandom(811);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const dark = new THREE.Color("#030d09");
    const mid = new THREE.Color("#081a12");
    const haze = new THREE.Color("#0d261b");

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (3.4 + Math.pow(rand(), 0.9) * 16.5);
      const z = -10.5 - rand() * 14;
      const height = 4.6 + rand() * 6.4;
      const width = height * (0.24 + rand() * 0.09);
      dummy.position.set(x, TREE.floorY + height / 2 - 0.15, z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(width, height, width);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.copy(dark).lerp(mid, rand() * 0.9);
      if (rand() > 0.82) color.lerp(haze, 0.35);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }, [mobile]);

  if (!forest) return null;
  return <primitive object={forest} />;
}

/* -------------------------------------------------------------------------- */
/*                                    Tree                                    */
/* -------------------------------------------------------------------------- */

function createFrondGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const addCone = (
    radius: number,
    length: number,
    rotY: number,
    droop: number,
    ox: number,
    oy: number,
    oz: number,
  ) => {
    const g = new THREE.ConeGeometry(radius, length, 6, 2, true);
    g.rotateZ(-Math.PI / 2 - droop);
    g.rotateY(rotY);
    g.translate(ox, oy, oz);
    parts.push(g);
  };
  // one long central needle tip with two shorter side tips, fanning like a bough
  addCone(0.34, 1.0, 0, 0.07, 0.5, 0.02, 0);
  addCone(0.27, 0.8, 0.34, 0.2, 0.45, 0.0, 0.14);
  addCone(0.27, 0.8, -0.34, 0.2, 0.45, 0.0, -0.14);
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error("Unable to build frond geometry");
  merged.computeVertexNormals();
  return merged;
}

function TreeModel() {
  const frondMesh = useMemo(() => {
    const geometry = createFrondGeometry();
    const material = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.9,
      metalness: 0.03,
      envMapIntensity: 0.4,
    });

    const rand = seededRandom(20241224);
    const tiers = 25;
    const transforms: Array<{
      matrix: THREE.Matrix4;
      color: THREE.Color;
    }> = [];

    const xAxis = new THREE.Vector3(1, 0, 0);
    const dir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const twist = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const matrix = new THREE.Matrix4();

    const dark = new THREE.Color("#061a12");
    const deep = new THREE.Color("#0d2b1d");
    const mid = new THREE.Color("#1a4630");
    const light = new THREE.Color("#2a6345");
    const color = new THREE.Color();

    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const y = THREE.MathUtils.lerp(TREE.baseY + 0.5, TREE.topY - 0.28, t);
      const r = treeRadiusAt(y) + 0.08;
      const count = Math.round(THREE.MathUtils.lerp(36, 13, Math.pow(t, 0.85)));
      const angleOffset = i * 2.39996 + (rand() - 0.5) * 0.2;

      for (let j = 0; j < count; j++) {
        const angle = angleOffset + (j / count) * Math.PI * 2 + (rand() - 0.5) * 0.16;
        const rr = r * (0.9 + rand() * 0.16);
        const len = rr * (0.76 + rand() * 0.16);
        const droop = THREE.MathUtils.lerp(0.14, 0.42, t) + (rand() - 0.5) * 0.08;
        const attach = rr * 0.13;

        pos.set(
          Math.cos(angle) * attach,
          y + (rand() - 0.5) * 0.14,
          Math.sin(angle) * attach,
        );
        dir.set(Math.cos(angle), -droop, Math.sin(angle)).normalize();
        quat.setFromUnitVectors(xAxis, dir);
        twist.setFromAxisAngle(dir, (rand() - 0.5) * 0.85);
        quat.premultiply(twist);

        scale.set(
          len,
          len * (0.86 + rand() * 0.22),
          len * (0.92 + rand() * 0.24),
        );
        matrix.compose(pos, quat, scale);

        // colour: deeper in the shaded interior, brighter on the outer tips
        const m = Math.min(1, 0.14 + t * 0.82 + rand() * 0.28);
        color.copy(dark).lerp(deep, m);
        if (rand() > 0.42) color.lerp(mid, 0.28 + rand() * 0.45);
        if (rand() > 0.8) color.lerp(light, 0.22 + rand() * 0.35);
        color.multiplyScalar(0.82 + rand() * 0.32);

        transforms.push({ matrix: matrix.clone(), color: color.clone() });
      }
    }

    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach(({ matrix: m, color: c }, index) => {
      mesh.setMatrixAt(index, m);
      mesh.setColorAt(index, c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }, []);

  return (
    <group>
      {/* dense inner cone so no background ever shows through the branches */}
      <mesh position={[0, 1.76, 0]}>
        <coneGeometry args={[1.96, 6.9, 32, 6]} />
        <meshStandardMaterial color="#07180f" roughness={1} metalness={0} />
      </mesh>

      {/* trunk */}
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.34, 7.55, 18, 4]} />
        <meshStandardMaterial color="#2a180f" roughness={0.95} metalness={0.02} />
      </mesh>

      {/* leader at the very top */}
      <mesh position={[0, TREE.topY - 0.02, 0]}>
        <coneGeometry args={[0.17, 0.72, 8, 3]} />
        <meshStandardMaterial color="#1c4a33" roughness={0.9} />
      </mesh>

      <primitive object={frondMesh} />
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Ribbon                                  */
/* -------------------------------------------------------------------------- */

function Ribbon() {
  const geometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const steps = 190;
    const turns = 2.35;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = THREE.MathUtils.lerp(TREE.baseY + 0.62, TREE.topY - 0.52, t);
      const theta = 0.85 + t * turns * Math.PI * 2;
      const r = foliageRadiusAt(y) + 0.07;
      points.push(new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 380, 0.052, 6, false);
  }, []);

  return (
    <mesh geometry={geometry} castShadow>
      <meshPhysicalMaterial
        color="#3f1417"
        roughness={0.64}
        metalness={0.08}
        clearcoat={0.12}
        clearcoatRoughness={0.5}
        sheen={0.28}
        sheenColor="#8e3e38"
        emissive="#100303"
        emissiveIntensity={0.2}
      />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- */
/*                               String lights                                */
/* -------------------------------------------------------------------------- */

const BULB_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uLight;
  uniform float uWave;
  uniform float uPixelRatio;
  attribute float aPhase;
  attribute float aSize;
  attribute float aWarm;
  varying float vAlpha;
  varying float vWarm;

  void main() {
    vec3 p = position;
    p.y += sin(uTime * 0.55 + aPhase * 22.0) * 0.016;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);

    float on = smoothstep(aPhase * 0.62, aPhase * 0.62 + 0.36, uWave);
    float twinkle = 0.62 + 0.38 * sin(uTime * (0.9 + aWarm * 1.5) + aPhase * 46.0);
    vAlpha = on * twinkle * (0.2 + uLight * 0.95);
    vWarm = aWarm;

    gl_PointSize = aSize * uPixelRatio * (132.0 / max(-mv.z, 1.0)) * (0.86 + twinkle * 0.4) * (0.75 + uLight * 0.25);
    gl_Position = projectionMatrix * mv;
  }
`;

const BULB_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vAlpha;
  varying float vWarm;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    float halo = pow(smoothstep(1.0, 0.0, d), 2.1);
    float core = smoothstep(0.3, 0.0, d);
    vec3 color = mix(vec3(1.0, 0.74, 0.38), vec3(1.0, 0.5, 0.16), vWarm);
    float alpha = (halo * 0.7 + core * 0.75) * vAlpha;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(color * alpha * 1.15, alpha);
  }
`;

function StringLights({
  lightRef,
  mobile,
}: {
  lightRef: AnimatedNumber;
  mobile: boolean;
}) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const beadMeshRef = useRef<THREE.InstancedMesh>(null);
  const dpr = Math.min(
    typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
    mobile ? 1.35 : 1.7,
  );

  const { bulbGeometry, wire, beadMesh } = useMemo(() => {
    const count = mobile ? 240 : 320;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    const warms = new Float32Array(count);
    const wirePoints: THREE.Vector3[] = [];
    const rand = seededRandom(1225);
    const turns = 4.55;

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = THREE.MathUtils.lerp(TREE.baseY + 0.52, TREE.topY - 0.36, t);
      const theta = 0.45 + t * turns * Math.PI * 2;
      const r = foliageRadiusAt(y) + 0.12 + (rand() - 0.5) * 0.07;
      const x = Math.sin(theta) * r;
      const z = Math.cos(theta) * r;
      const yy = y + Math.sin(theta * 5.0 + i) * 0.05 + (rand() - 0.5) * 0.08;

      positions[i * 3] = x;
      positions[i * 3 + 1] = yy;
      positions[i * 3 + 2] = z;
      phases[i] = t;
      sizes[i] = 0.82 + rand() * 0.72;
      warms[i] = rand();
      if (i % 2 === 0) wirePoints.push(new THREE.Vector3(x, yy, z));
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aWarm", new THREE.BufferAttribute(warms, 1));

    const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePoints);
    const wireMat = new THREE.LineBasicMaterial({
      color: "#4b3a22",
      transparent: true,
      opacity: 0.55,
    });
    const line = new THREE.Line(wireGeo, wireMat);
    line.frustumCulled = false;

    // Little glass beads of light along the same spiral.
    const beadGeo = new THREE.SphereGeometry(0.041, 8, 6);
    const beadMat = new THREE.MeshBasicMaterial({ color: "#33200c" });
    const beads = new THREE.InstancedMesh(beadGeo, beadMat, count);
    const beadRand = seededRandom(771);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      dummy.position.set(
        positions[i * 3],
        positions[i * 3 + 1],
        positions[i * 3 + 2],
      );
      dummy.scale.setScalar(0.72 + beadRand() * 0.62);
      dummy.updateMatrix();
      beads.setMatrixAt(i, dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    beads.frustumCulled = false;

    return { bulbGeometry: geo, wire: line, beadMesh: beads };
  }, [mobile]);

  useFrame((state) => {
    const l = lightRef.current.value;
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      materialRef.current.uniforms.uLight.value = l;
      materialRef.current.uniforms.uWave.value = THREE.MathUtils.clamp(l, 0, 1);
      materialRef.current.uniforms.uPixelRatio.value = dpr;
    }
    const beadMaterial = beadMeshRef.current?.material as THREE.MeshBasicMaterial | undefined;
    if (beadMaterial) {
      beadMaterial.color.setRGB(
        0.07 + l * 0.9,
        0.04 + l * 0.52,
        0.015 + l * 0.16,
      );
    }
  });

  return (
    <group>
      <points geometry={bulbGeometry} frustumCulled={false} renderOrder={5}>
        <shaderMaterial
          ref={materialRef}
          vertexShader={BULB_VERTEX}
          fragmentShader={BULB_FRAGMENT}
          uniforms={{
            uTime: { value: 0 },
            uLight: { value: 0.04 },
            uWave: { value: 0.04 },
            uPixelRatio: { value: 1 },
          }}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
      <primitive object={wire} />
      <primitive ref={beadMeshRef} object={beadMesh} />
    </group>
  );
}