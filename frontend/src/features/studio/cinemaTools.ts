import {
  Camera,
  Clapperboard,
  Image as Picture,
  Layers,
  MousePointerClick,
  Music2,
  Palette,
  Shapes,
  Sparkles,
  Sun,
  Waves,
} from "lucide-react-upstream";
import type { Playhead } from "../invitation-runtime/studioClock";
import type { MotionTrack } from "./motion";
import type { TrackStyle } from "./cinema";
export const panels = {
  assets: ["Aset", Layers],
  motion: ["Gerakan", Waves],
  scene: ["Transisi", Clapperboard],
  background: ["Latar", Picture],
  style: ["Gaya", Palette],
  depth: ["Parallax", Shapes],
  camera: ["Kamera", Camera],
  light: ["Masker & cahaya", Sun],
  audio: ["Musik", Music2],
  actions: ["Interaksi", MousePointerClick],
  particles: ["Partikel", Sparkles],
} as const;
export type Panel = keyof typeof panels;
export const panelTitles: Record<Panel, string> = {
  assets: "Komposisi aset",
  motion: "Gerakan layer",
  scene: "Transisi adegan",
  background: "Latar belakang",
  style: "Palet & tipografi",
  depth: "Parallax",
  camera: "Kamera virtual",
  light: "Masker & cahaya",
  audio: "Musik undangan",
  actions: "Objek interaktif",
  particles: "Partikel",
};
export const bound = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(v)));
export const stamp = (ms: number) => (ms / 1000).toFixed(2) + " s";
export function trackName(t: MotionTrack, i: number, style?: TrackStyle) {
  return (
    style?.label.trim() ||
    (style?.source === "clock" ? "Jam" : style?.source === "letter" ? "Surat" : style?.source === "flower" ? "Bunga" : style?.source === "photo" ? "Foto" : t.asset ? "Gambar" : "Daun") +
      " " +
      (i + 1)
  );
}

// Only the timeline and currently selected scene subscribe to frame updates.
// Never revalidate the manifest or read the asset library on playback ticks.
export function createPlayhead(): Playhead {
  const listeners = new Set<() => void>();
  let time = 1500;
  return {
    read: () => time,
    set(ms) {
      time = ms;
      for (const fn of listeners) fn();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}
