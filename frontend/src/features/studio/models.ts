import {bundled} from "@/features/media/bundled";
import { destinations, type Destination } from "../invitation-runtime/sections";
import type { Template } from "@/types";

export const scenes = {
  essential: "ivory",
  alive: "pawiwahan",
  story: "aurora",
  beyond: "pixel",
  infinity: "little",
} as const;
export type Scene = (typeof scenes)[Template["tier"]] | "aurora-film" | "aurora-walk";
export const supportsScene = (master: Template["tier"], scene?: Scene) =>
  Object.hasOwn(scenes, master) &&
  (scenes[master] === scene ||
    (master === "beyond" && scene === "aurora-film") ||
    (master === "infinity" && scene === "aurora-walk"));
export const backdrop = (scene: Scene) => bundled("/covers/" + (scene === "aurora-walk" ? "aurora-camp" : scene) + ".webp");
export type Layer = {
  asset: string;
  blur: number;
  glare: number;
  focus: number;
  zoom: number;
};
export type Layers = Partial<Record<Destination | "map" | "cover" | "header", Layer>>;
export const emptyLayer: Layer = {
  asset: "",
  blur: 0,
  glare: 0,
  focus: 50,
  zoom: 100,
};
export const slots = {
  cover: "Sampul",
  header: "Halaman dalam",
  ...destinations,
  map: "Peta permainan",
};
export const isLayer = (x: Layer) =>
  !!x &&
  Object.keys(x).sort().join() === "asset,blur,focus,glare,zoom" &&
  typeof x.asset === "string" &&
  (!x.asset || /^[a-f0-9]{64}$/.test(x.asset)) &&
  [x.blur, x.glare, x.focus, x.zoom].every(Number.isInteger) &&
  x.blur >= 0 &&
  x.blur <= 16 &&
  x.glare >= 0 &&
  x.glare <= 50 &&
  x.focus >= 0 &&
  x.focus <= 100 &&
  x.zoom >= 100 &&
  x.zoom <= 200;
