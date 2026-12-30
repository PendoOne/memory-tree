import * as THREE from "three";

/** Shared measurements for the tree, used by the model and the ornaments. */
export const TREE = {
  baseY: -2.2,
  topY: 5.35,
  height: 7.55,
  baseRadius: 2.55,
  floorY: -2.2,
} as const;

/** Approximate foliage radius at a given world height (0 at the top). */
export function treeRadiusAt(y: number): number {
  const t = THREE.MathUtils.clamp((TREE.topY - y) / TREE.height, 0, 1);
  return TREE.baseRadius * Math.pow(t, 0.88) + 0.1;
}

/**
 * The visible outer envelope of the foliage (where drooping branch tips end).
 * The boughs are attached higher up the trunk, so this differs from
 * `treeRadiusAt(y)` and is what ornaments, ribbons and lights should hug.
 */
export function foliageRadiusAt(y: number): number {
  let attachY = y + 0.35;
  for (let i = 0; i < 4; i++) {
    const t = THREE.MathUtils.clamp((TREE.topY - attachY) / TREE.height, 0, 1);
    const r = treeRadiusAt(attachY) + 0.08;
    const droop = THREE.MathUtils.lerp(0.15, 0.42, t);
    attachY = y + r * 0.84 * droop;
  }
  const t = THREE.MathUtils.clamp((TREE.topY - attachY) / TREE.height, 0, 1);
  return (treeRadiusAt(attachY) + 0.08) * 0.93;
}

/**
 * Place something on the front surface of the tree.
 * angle is measured from the +Z axis (towards the camera) around +Y.
 */
export function onTreeSurface(
  angle: number,
  y: number,
  offset = 0.24,
): [number, number, number] {
  const r = foliageRadiusAt(y) + offset;
  return [Math.sin(angle) * r, y, Math.cos(angle) * r];
}

/** Deterministic PRNG so the tree looks identical on every visit. */
export function seededRandom(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}