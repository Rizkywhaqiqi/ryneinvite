export type Shot = {
  place: "lake" | "camp";
  // Normalized focal point in the painting, magnification relative to frame height.
  x: number;
  y: number;
  zoom: number;
};
export const lake: Shot = { place: "lake", x: 0.5, y: 0.5, zoom: 1 };
export const camp: Shot = { place: "camp", x: 0.429, y: 0.5, zoom: 1 };
const clamp = (n: number, low = 0, high = 1) =>
  Math.max(low, Math.min(high, n));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const tau = 2 * Math.PI;
type Context = CanvasRenderingContext2D;

// Each branch is built once. Draw the two sides at different depths during the dolly.
function pine(doc: Document) {
  const sprite = doc.createElement("canvas");
  sprite.width = 440;
  sprite.height = 800;
  const g = sprite.getContext("2d")!;
  let seed = 19;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let row = 0; row < 28; row++) {
    const y = 25 + row * 28;
    const reach = 90 + random() * 90 + row * 8;
    for (let level = 0; level < 3; level++) {
      g.strokeStyle = ["#051729", "#0d283e", "#1c425a"][level];
      g.lineCap = "round";
      g.lineWidth = 6 - level * 2;
      g.beginPath();
      for (let i = 0; i < 72; i++) {
        const t = i / 72,
          x = t * reach,
          base = y + Math.sin(t * 2.7) * 54 - level * 4;
        g.moveTo(x, base);
        g.lineTo(
          x + 12 + random() * 28,
          base + (random() - 0.3) * (62 - level * 10) * (1 - t * 0.65),
        );
      }
      g.stroke();
    }
  }
  return sprite;
}

// A separate sky plane, gently changing brightness and direction above the ridge.
function aurora(g: Context, seconds: number, w: number, h: number) {
  g.save();
  g.globalCompositeOperation = "screen";
  const initial = g.globalAlpha;
  for (let i = 0; i < 42; i++) {
    const t = i / 41,
      x = t * w;
    const base =
      h *
      (0.082 +
        0.048 * Math.sin(5 * t + seconds * 0.46) +
        0.012 * Math.cos(10 * t + seconds * 0.3));
    const color = g.createLinearGradient(
      x,
      base - h * 0.18,
      x,
      base + h * 0.035,
    );
    color.addColorStop(0, "#64efce00");
    color.addColorStop(0.78, "#37d2b42a");
    color.addColorStop(1, "#50ebed00");
    g.fillStyle = color;
    g.globalAlpha = initial * (0.7 + 0.21 * Math.cos(23 * t + seconds));
    g.beginPath();
    g.moveTo(x, base + h * 0.035);
    g.lineTo(x + w * 0.035, base + h * 0.035);
    g.lineTo(x + w * 0.17, base - h * 0.18);
    g.lineTo(x + w * 0.11, base - h * 0.18);
    g.fill();
  }
  g.restore();
}
function glow(g: Context, x: number, y: number, r: number, alpha: number) {
  const color = g.createRadialGradient(x, y, 0, x, y, r);
  color.addColorStop(0, "rgba(255,243,168," + alpha + ")");
  color.addColorStop(0.2, "rgba(255,179,63," + alpha * 0.52 + ")");
  color.addColorStop(1, "rgba(255,143,33,0)");
  g.fillStyle = color;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function butterfly(g: Context, t: number, w: number, h: number) {
  const x = (t * 0.94 + 0.03 + 0.073 * Math.sin(11 * t)) * w;
  const y = (0.85 - t * 0.72 + 0.052 * Math.cos(15 * t)) * h;
  g.save();
  g.translate(x, y);
  g.rotate(0.46 + 0.3 * Math.sin(11 * t));
  const size = (h / 650) * (0.55 + 1.15 * Math.sin(t * Math.PI));
  g.scale(size, size);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side * (0.55 + 0.44 * Math.sin(t * 65)), 1);
    const wing = g.createLinearGradient(0, 6, 20, -17);
    wing.addColorStop(0, "#c25557");
    wing.addColorStop(0.6, "#ffbd89");
    wing.addColorStop(1, "#fff2c4");
    g.fillStyle = wing;
    g.strokeStyle = "#813840";
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(7, -16, 28, -24, 22, -10);
    g.quadraticCurveTo(20, 1, 10, 2);
    g.bezierCurveTo(21, 10, 6, 18, 0, 3);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(17, -10);
    g.moveTo(0, 0);
    g.lineTo(11, 4);
    g.stroke();
    g.restore();
  }
  g.restore();
}

export function camera(
  canvas: HTMLCanvasElement,
  vista: HTMLImageElement,
  panorama: HTMLImageElement,
  effects = true,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const g = ctx;
  const tree = effects ? pine(canvas.ownerDocument) : null;
  let w = 1,
    h = 1;
  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const dpr = Math.min(
      2,
      canvas.ownerDocument.defaultView!.devicePixelRatio,
      1440 / Math.max(h, 1),
    );
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  function paint(
    shot: Shot,
    zoom: number,
    alpha: number,
    seconds: number,
    still: boolean,
  ) {
    const img = shot.place === "camp" ? panorama : vista;
    if (!img.naturalWidth || !alpha) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    const height = Math.max(w / ratio, h * zoom),
      width = height * ratio;
    const left = clamp(w / 2 - shot.x * width, w - width, 0),
      top = clamp(h / 2 - shot.y * height, h - height, 0);
    g.save();
    g.globalAlpha = alpha;
    g.drawImage(img, left, top, width, height);
    if (effects && !still && shot.place === "lake" && zoom < 1.17) {
      g.save();
      g.globalAlpha = alpha * clamp((1.17 - zoom) / 0.15);
      aurora(g, seconds, w, h);
      g.restore();
    }
    if (effects && !still && shot.place === "camp") {
      const x = left + width * 0.53,
        y = top + height * 0.85;
      glow(g, x, y, height * (0.15 + 0.012 * Math.cos(seconds * 14)), 0.59);
      for (let i = 0; i < 28; i++) {
        const u = (seconds * (0.32 + 0.07 * (i % 4)) + i * 0.71) % 1;
        glow(
          g,
          x + height * (0.046 * Math.sin(i * 24 + u * 3) + u * 0.044),
          y - height * 0.25 * u,
          4,
          1 - u,
        );
      }
    }
    g.restore();
  }
  const draw = (
    from: Shot,
    to: Shot,
    progress: number,
    seconds: number,
    still: boolean,
  ) => {
    if (!w || !h) return;
    const t = still ? progress : smooth(clamp(progress));
    const push = still ? 0 : 0.053 * Math.sin(progress * Math.PI) ** 2;
    g.clearRect(0, 0, w, h);
    if (from.place === to.place) {
      const shot = { ...to, x: mix(from.x, to.x, t), y: mix(from.y, to.y, t) };
      paint(shot, mix(from.zoom, to.zoom, t) + push, 1, seconds, still);
    } else if (still) {
      const shot = t === 0 ? from : to;
      paint(shot, shot.zoom, 1, seconds, true);
    } else {
      if (t < 1) paint(from, from.zoom + 0.45 * t, 1, seconds, still);
      paint(to, to.zoom + 0.12 * (1 - t) + push, t, seconds, still);
    }
    if (still || !effects) return;
    // Perspective projection for near trees and strands of bulbs at the forest entrance.
    if (
      tree &&
      from.place === "lake" &&
      to.place === "camp" &&
      progress < 0.4
    ) {
      const travel = progress / 0.4;
      g.save();
      g.globalAlpha = Math.sin(travel * Math.PI);
      for (const side of [-1, 1]) {
        const depth = (side < 0 ? 1.24 : 1.1) - travel;
        const size = (h * 0.8) / depth;
        g.save();
        g.translate(w / 2, h * 0.49);
        g.scale(side, 1);
        g.drawImage(
          tree,
          -(0.42 + 0.29 * travel) * size,
          -0.59 * size,
          0.55 * size,
          size,
        );
        g.restore();
      }
      for (let i = -8; i <= 8; i++) {
        const u = i / 8,
          depth = 1.15 - travel;
        const x = w / 2 + (w * 0.64 * u) / depth,
          y = h * (0.52 - (0.085 + 0.27 * u * u) / depth);
        glow(g, x, y, 10 / depth, 0.95);
      }
      g.restore();
    }
    for (let i = 0; i < 46; i++) {
      const depth = 0.45 + (i % 7) * 0.24;
      const phase = ((seconds * 0.033) / depth + i * 0.313) % 1;
      const x =
        w *
        ((i * 0.618 +
          0.13 +
          0.042 * Math.sin(phase * 6 + i) +
          (0.15 * (0.5 - mix(from.x, to.x, t))) / depth +
          1) %
          1);
      const y = h * (1 - phase);
      const a =
        Math.sin(phase * Math.PI) * (0.63 + 0.32 * Math.sin(seconds * 2 + i));
      if (i % 3 === 0) glow(g, x, y, 7 / depth, a);
      g.fillStyle = "rgba(255,238,180," + a + ")";
      g.beginPath();
      g.arc(x, y, 1.16 / depth, 0, tau);
      g.fill();
    }
    if (from.place === "camp" && to.place === "lake" && progress < 0.86)
      butterfly(g, progress / 0.86, w, h);
  };
  return { resize, draw };
}
