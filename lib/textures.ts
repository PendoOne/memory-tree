import * as THREE from "three";

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Soft radial glow (used for halos, light pools and sprites). */
export function makeGlowTexture(
  stops: Array<[number, string]> = [
    [0, "rgba(255, 236, 196, 1)"],
    [0.28, "rgba(255, 201, 120, 0.55)"],
    [0.62, "rgba(255, 170, 80, 0.14)"],
    [1, "rgba(255, 160, 70, 0)"],
  ],
  size = 256,
): THREE.Texture {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  for (const [stop, color] of stops) gradient.addColorStop(stop, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Four-point star flare for the tree topper. */
export function makeStarFlareTexture(size = 512): THREE.Texture {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;

  const halo = ctx.createRadialGradient(c, c, 0, c, c, c);
  halo.addColorStop(0, "rgba(255, 244, 214, 0.95)");
  halo.addColorStop(0.16, "rgba(255, 211, 132, 0.55)");
  halo.addColorStop(0.42, "rgba(255, 178, 84, 0.14)");
  halo.addColorStop(1, "rgba(255, 160, 70, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Diagonal + straight rays
  ctx.globalCompositeOperation = "lighter";
  const drawRay = (angle: number, length: number, width: number) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(angle);
    const ray = ctx.createLinearGradient(-length, 0, length, 0);
    ray.addColorStop(0, "rgba(255, 220, 150, 0)");
    ray.addColorStop(0.5, "rgba(255, 244, 214, 0.95)");
    ray.addColorStop(1, "rgba(255, 220, 150, 0)");
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(-length, 0);
    ctx.quadraticCurveTo(0, -width, length, 0);
    ctx.quadraticCurveTo(0, width, -length, 0);
    ctx.fill();
    ctx.restore();
  };
  drawRay(0, c * 0.96, 7);
  drawRay(Math.PI / 2, c * 0.9, 7);
  drawRay(Math.PI / 4, c * 0.55, 3.5);
  drawRay(-Math.PI / 4, c * 0.55, 3.5);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Soft, irregular mist sheet that hangs above the snow. */
export function makeMistTexture(size = 512): THREE.Texture {
  const canvas = makeCanvas(size, size / 2);
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const blobs = [
    [0.5, 0.55, 0.46, 0.42],
    [0.26, 0.6, 0.3, 0.5],
    [0.74, 0.58, 0.32, 0.46],
    [0.4, 0.42, 0.24, 0.34],
    [0.62, 0.5, 0.2, 0.3],
  ];
  for (const [x, y, rx, ry] of blobs) {
    const g = ctx.createRadialGradient(
      x * canvas.width,
      y * canvas.height,
      0,
      x * canvas.width,
      y * canvas.height,
      rx * canvas.width,
    );
    g.addColorStop(0, "rgba(190, 214, 196, 0.34)");
    g.addColorStop(0.45, "rgba(160, 190, 172, 0.13)");
    g.addColorStop(1, "rgba(140, 170, 150, 0)");
    ctx.save();
    ctx.translate(x * canvas.width, y * canvas.height);
    ctx.scale(1, (ry * canvas.height) / (rx * canvas.width));
    ctx.translate(-x * canvas.width, -y * canvas.height);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Dark frosted ground with sparse glints, so the floor is not a flat colour. */
export function makeFrostTexture(size = 512): THREE.Texture {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext("2d")!;
  const base = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    0,
    size * 0.5,
    size * 0.5,
    size * 0.55,
  );
  base.addColorStop(0, "#1d2d26");
  base.addColorStop(0.5, "#12211b");
  base.addColorStop(1, "#0a1511");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = rand() * 1.4 + 0.2;
    const warm = rand() > 0.72;
    ctx.fillStyle = warm
      ? `rgba(226, 196, 140, ${0.05 + rand() * 0.12})`
      : `rgba(180, 210, 195, ${0.03 + rand() * 0.09})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3.5, 3.5);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}