import { destinations, type Destination } from "../invitation-runtime/sections";

export const motionSlots = { cover: "Sampul", header: "Halaman dalam", ...destinations } as const;
export type MotionSlot = Destination | "cover" | "header";
export const easings = ["linear", "ease-in", "ease-out", "ease-in-out"] as const;
export type Easing = (typeof easings)[number];
export type Frame = { at: number; x: number; y: number; scale: number; rotate: number; opacity: number };
export type MotionTrack = {
  id: string; slot: MotionSlot; asset: string; left: number; top: number; size: number;
  duration: number; delay: number; repeat: "once" | "loop"; easing: Easing; frames: Frame[];
};
export const MAX_TRACKS = 12;
export const MAX_FRAMES = 8;
export const neutral: Frame = { at: 0, x: 0, y: 0, scale: 100, rotate: 0, opacity: 100 };
export const presets = {
  float: [neutral, { ...neutral, at: 50, y: -12, rotate: 6 }, { ...neutral, at: 100 }],
  sway: [{ ...neutral, rotate: -8 }, { ...neutral, at: 50, rotate: 8 }, { ...neutral, at: 100, rotate: -8 }],
  enter: [{ ...neutral, y: 24, opacity: 0 }, { ...neutral, at: 100 }],
  pulse: [neutral, { ...neutral, at: 50, scale: 112 }, { ...neutral, at: 100 }],
};
const object = (v: unknown, fields: string) => !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).sort().join(",") === fields;
const integer = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
export function validateMotion(value: unknown, available: (id: string) => unknown): MotionTrack[] {
  const bad = (): never => { throw Error("Animasi tidak valid: periksa aset, posisi, durasi dan urutan keyframe."); };
  if (!Array.isArray(value) || value.length > MAX_TRACKS) return bad();
  const ids = new Set<string>();
  for (const t of value) {
    if (!object(t, "asset,delay,duration,easing,frames,id,left,repeat,size,slot,top") ||
      typeof t.id !== "string" || !/^[a-z0-9-]{1,40}$/.test(t.id) || ids.has(t.id) ||
      typeof t.slot !== "string" || !Object.hasOwn(motionSlots, t.slot) ||
      typeof t.asset !== "string" || (t.asset !== "" && (!/^[a-f0-9]{64}$/.test(t.asset) || !available(t.asset))) ||
      !integer(t.left, 0, 100) || !integer(t.top, 0, 100) || !integer(t.size, 4, 50) ||
      !integer(t.duration, 300, 20000) || !integer(t.delay, 0, 5000) ||
      !["once", "loop"].includes(t.repeat) || !easings.includes(t.easing) ||
      !Array.isArray(t.frames) || t.frames.length < 2 || t.frames.length > MAX_FRAMES) bad();
    ids.add(t.id);
    let previous = -1;
    for (const f of t.frames) {
      if (!object(f, "at,opacity,rotate,scale,x,y") || !integer(f.at, 0, 100) || f.at <= previous ||
        !integer(f.x, -100, 100) || !integer(f.y, -100, 100) ||
        !integer(f.scale, 20, 180) || !integer(f.rotate, -180, 180) || !integer(f.opacity, 0, 100)) bad();
      previous = f.at;
    }
    if (t.frames[0].at !== 0 || previous !== 100) bad();
  }
  return value;
}
export const keyframes = (t: MotionTrack): Keyframe[] => t.frames.map(f => ({
  offset: f.at / 100, easing:t.easing,
  transform: `translate(${f.x}%, ${f.y}%) rotate(${f.rotate}deg) scale(${f.scale / 100})`,
  opacity: f.opacity / 100,
}));
export const timing = (t: MotionTrack): KeyframeAnimationOptions => ({
  duration: t.duration, delay: t.delay, iterations: t.repeat === "loop" ? Infinity : 1,
  easing: "linear", fill: "both",
});
