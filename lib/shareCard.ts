import {
  CONFIG,
  getFinalMessage,
  type Language,
} from "@/lib/content";
import { COPY, fmt } from "@/lib/i18n";

const W = 1080;
const H = 1350;

type Spaced = CanvasRenderingContext2D & { letterSpacing?: string };

function spaced(ctx: Spaced, value: string) {
  if ("letterSpacing" in ctx) ctx.letterSpacing = value;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.split(/\s+/);
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
  }
  return lines;
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i;
    const rad = i % 2 === 0 ? r : r * 0.28;
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.strokeStyle = "rgba(214, 174, 97, 0.5)";
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  ctx.strokeStyle = "rgba(214, 174, 97, 0.8)";
  ctx.lineWidth = 3;
  const len = 46;
  const m = 58;
  const corners: Array<[number, number, number, number]> = [
    [m, m, 1, 1],
    [W - m, m, -1, 1],
    [m, H - m, 1, -1],
    [W - m, H - m, -1, -1],
  ];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + sx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * len);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Paints a 4:5 keepsake card from the live 3D scene + the birthday copy.
 * The WebGL canvas must have been created with `preserveDrawingBuffer: true`.
 */
export async function buildWishCard(
  sceneCanvas: HTMLCanvasElement | null,
  lang: Language,
): Promise<Blob> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* fonts are a nicety, not a requirement */
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available");
  const c = ctx as Spaced;

  const copy = COPY[lang];
  const name = CONFIG.name;
  const greeting = fmt(copy.ending.greeting, { name });
  const commaMatch = greeting.match(/[,，]/);
  const comma = commaMatch ? commaMatch.index ?? -1 : -1;
  const greetingFirst = comma >= 0 ? greeting.slice(0, comma + 1) : greeting;
  const greetingRest = comma >= 0 ? greeting.slice(comma + 1).trim() : "";
  const message = getFinalMessage();
  const signoff = fmt(copy.ending.signoff, { from: CONFIG.from });
  const eyebrow = copy.ending.eyebrow; // keep the card copy identical to the HTML ending

  /* ------------------------------ backdrop ------------------------------ */
  const base = ctx.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, "#06150f");
  base.addColorStop(0.5, "#0a1d15");
  base.addColorStop(1, "#04100c");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  if (sceneCanvas && sceneCanvas.width > 0 && sceneCanvas.height > 0) {
    // Cover-crop the live scene into the portrait card.
    const scale = Math.max(W / sceneCanvas.width, H / sceneCanvas.height);
    const sw = W / scale;
    const sh = H / scale;
    const sx = (sceneCanvas.width - sw) * 0.5;
    const sy = (sceneCanvas.height - sh) * 0.5;
    try {
      ctx.drawImage(sceneCanvas, sx, sy, sw, sh, 0, 0, W, H);
    } catch {
      /* if the GPU buffer cannot be read, the painted backdrop still carries the card */
    }
  }

  // Warm bloom near the star, then a deep gradient so the words stay legible.
  const bloom = ctx.createRadialGradient(W * 0.42, H * 0.1, 10, W * 0.42, H * 0.1, W * 0.62);
  bloom.addColorStop(0, "rgba(255, 196, 110, 0.36)");
  bloom.addColorStop(0.45, "rgba(214, 164, 84, 0.12)");
  bloom.addColorStop(1, "rgba(214, 164, 84, 0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, W, H);

  const veil = ctx.createLinearGradient(0, 0, 0, H);
  veil.addColorStop(0, "rgba(4, 16, 12, 0.08)");
  veil.addColorStop(0.34, "rgba(4, 14, 10, 0.2)");
  veil.addColorStop(0.52, "rgba(4, 14, 10, 0.72)");
  veil.addColorStop(0.72, "rgba(4, 13, 9, 0.93)");
  veil.addColorStop(1, "rgba(3, 10, 8, 0.97)");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, W, H);

  drawFrame(ctx);

  /* ------------------------------- content ------------------------------ */
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  const eyebrowText = eyebrow.toUpperCase();
  const firstSize = 84;
  const nameSize = 122;
  const signSize = 82;

  // Pick a message size that keeps the whole block inside the card.
  let msgSize = 37;
  let msgLines: string[] = [];
  let msgLineHeight = msgSize * 1.34;
  let total = 0;
  for (; msgSize >= 28; msgSize -= 2) {
    ctx.font = `400 ${msgSize}px "Cormorant Garamond", Georgia, serif`;
    msgLines = wrapLines(ctx, message, 820);
    msgLineHeight = msgSize * 1.34;
    total =
      40 +
      30 +
      firstSize +
      (greetingRest ? 18 + nameSize : 0) +
      58 +
      msgLines.length * msgLineHeight +
      22 +
      signSize;
    if (600 + total <= 1200) break;
  }

  // Vertically balance the copy in the lower half, under the glowing tree.
  const top = 600 + Math.max(0, (600 - total) / 2) + 10;
  let y = top + 20;

  // Eyebrow with hairlines
  ctx.fillStyle = "#D6AE61";
  spaced(c, "7px");
  ctx.font = '500 21px "Manrope", system-ui, sans-serif';
  const eyebrowW = ctx.measureText(eyebrowText).width;
  ctx.fillText(eyebrowText, W / 2, y);
  ctx.strokeStyle = "rgba(214, 174, 97, 0.55)";
  ctx.lineWidth = 1.5;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + dir * (eyebrowW / 2 + 24), y - 8);
    ctx.lineTo(W / 2 + dir * (eyebrowW / 2 + 68), y - 8);
    ctx.stroke();
  }

  // Greeting
  y += 30 + firstSize;
  spaced(c, "0px");
  ctx.fillStyle = "#F1E8D2";
  ctx.font = `500 ${firstSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(greetingFirst, W / 2, y);

  if (greetingRest) {
    y += 18 + nameSize;
    ctx.fillStyle = "#E7C47F";
    ctx.font = `400 ${nameSize}px "Italianno", "Cormorant Garamond", "PingFang SC", "Microsoft YaHei", cursive`;
    ctx.fillText(greetingRest, W / 2, y);
  }

  // Divider
  y += 34;
  ctx.strokeStyle = "rgba(214, 174, 97, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 118, y);
  ctx.lineTo(W / 2 - 24, y);
  ctx.moveTo(W / 2 + 24, y);
  ctx.lineTo(W / 2 + 118, y);
  ctx.stroke();
  ctx.fillStyle = "#E7C47F";
  sparkle(ctx, W / 2, y, 8);

  // Message
  ctx.fillStyle = "rgba(232, 220, 192, 0.92)";
  ctx.font = `400 ${msgSize}px "Cormorant Garamond", Georgia, serif`;
  y += 24;
  for (const line of msgLines) {
    y += msgLineHeight;
    ctx.fillText(line, W / 2, y - msgLineHeight * 0.3);
  }

  // Sign-off
  y += 22 + signSize * 0.62;
  ctx.fillStyle = "#E7C47F";
  ctx.font = `400 ${signSize}px "Italianno", "Cormorant Garamond", "PingFang SC", "Microsoft YaHei", cursive`;
  ctx.fillText(signoff, W / 2, y);

  // A small closing flourish (no branding / watermark).
  ctx.strokeStyle = "rgba(214, 174, 97, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 46, H - 86);
  ctx.lineTo(W / 2 + 46, H - 86);
  ctx.stroke();
  ctx.fillStyle = "#E7C47F";
  sparkle(ctx, W / 2, H - 86, 6);

  // A few drifting sparks for warmth
  ctx.fillStyle = "rgba(240, 206, 138, 0.7)";
  for (const [sx, sy, sr] of [
    [150, 640, 6],
    [930, 600, 5],
    [890, 780, 4],
    [180, 860, 4],
    [960, 1120, 5],
  ] as Array<[number, number, number]>) {
    sparkle(ctx, sx, sy, sr);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the card"))),
      "image/png",
      0.95,
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}