import type { Template } from "@/types";
import type { Manifest } from "./manifest";
import {
  motionSlots,
  type MotionSlot,
  type MotionTrack,
  easings,
  type Easing,
} from "./motion";
import { destinations, type Destination } from "../invitation-runtime/sections";

export const transitions = {
  none: "Tanpa transisi",
  fade: "Pudar",
  stack: "Tumpuk",
  left: "Geser kiri",
  right: "Geser kanan",
  up: "Geser naik",
  down: "Geser turun",
  zoomIn: "Zoom in · kecil ke normal",
  zoomDeep: "Zoom in · mendekat",
  zoomOut: "Zoom out",
  curtain: "Tirai",
};
// Additional magnification of the artwork; text and form layout stay intact.
export const deepZoom = 1.35;
export const looks = {
  none: "Asli",
  circle: "Lingkaran",
  arch: "Lengkung",
  soft: "Tepi lembut",
  diamond: "Belah ketupat",
};
export const fonts = [
  "Playfair Display",
  "Lora",
  "DM Sans",
  "Georgia",
] as const;
export const effects = {
  none: "Diam",
  rise: "Muncul naik",
  dissolve: "Memudar",
  scale: "Membesar",
};
export const atmospheres = {
  none: "Nonaktif",
  petal: "Kelopak",
  star: "Cahaya",
  snow: "Salju",
  leaf: "Daun",
};
type Font = (typeof fonts)[number];
export type SceneStyle = {
  fill: "master" | "solid" | "gradient";
  from: string;
  to: string;
  angle: number;
  transition: keyof typeof transitions;
  duration: number;
  curve: Easing;
  trigger: "enter" | "scroll";
  overlap: number;
  title: keyof typeof effects;
  photo: keyof typeof effects;
  background: "still" | "push" | "pull" | "drift";
  depth: number;
  camera: boolean;
  x: number;
  y: number;
  zoom: number;
  endX: number;
  endY: number;
  endZoom: number;
  particles: keyof typeof atmospheres;
  count: number;
  speed: number;
  wind: number;
  radius: number;
  color: string;
  light: number;
  shade: number;
};
export type TrackStyle = {
  rotation: number;
  depth: number;
  mask: keyof typeof looks;
  hidden: boolean;
  link: Destination | "";
  label: string;
  basedOn: "time" | "scroll";
  source: "art" | "photo" | "clock" | "letter" | "flower";
};
export type Cinema = {
  heading: Font;
  body: Font;
  paper: string;
  ink: string;
  soft: string;
  audio: { enabled: boolean; loop: boolean; volume: number };
  sections: Partial<Record<MotionSlot, SceneStyle>>;
  tracks: Record<string, TrackStyle>;
};
export type FilmDesign = Manifest & {
  schema: 6;
  cinema: Cinema;
  motionTracks: MotionTrack[];
};
export const defaultScene: SceneStyle = {
  fill: "master",
  from: "#fbf6eb",
  to: "#ccb37d",
  angle: 140,
  transition: "none",
  duration: 850,
  curve: "ease-out",
  trigger: "enter",
  overlap: 30,
  title: "none",
  photo: "none",
  background: "still",
  depth: 0,
  camera: false,
  x: 50,
  y: 50,
  zoom: 100,
  endX: 50,
  endY: 50,
  endZoom: 125,
  particles: "none",
  count: 8,
  speed: 8,
  wind: 12,
  radius: 6,
  color: "#ffe6a8",
  light: 0,
  shade: 0,
};
export const normalTrack: TrackStyle = {
  rotation: 0,
  depth: 0,
  mask: "none",
  hidden: false,
  link: "",
  label: "",
  basedOn: "time",
  source: "art",
};
export const colors = {
  sage: ["#f4f3ec", "#2e342d", "#e9efe4"],
  editorial: ["#faf8f3", "#1b1b18", "#efece3"],
  royal: ["#1e1b16", "#f3ead8", "#2c2820"],
};
export function supportsCinema(m: Manifest) {
  return (
    m.schema >= 4 &&
    m.family === "cinematic" &&
    (m.master === "essential" ||
      m.master === "alive" ||
      m.master === "story" ||
      (m.master === "beyond" && m.scene === "aurora-film"))
  );
}
export function gates(tier: Template["tier"]) {
  return {
    depth: tier !== "essential",
    advanced: tier === "story" || tier === "beyond",
    interaction: tier === "beyond",
  };
}
export function upgradeCinema(m: Manifest): FilmDesign {
  if (!supportsCinema(m))
    throw Error("Pilih master sinematik v4 atau lebih baru.");
  const [paper, ink, soft] = colors[m.palette];
  return structuredClone({
    ...m,
    schema: 6 as const,
    masterVersion: "1" as const,
    sceneAssets: m.sceneAssets ?? {},
    motionTracks: m.motionTracks ?? [],
    cinema: m.cinema ?? {
      heading: "Playfair Display",
      body: "DM Sans",
      paper,
      ink,
      soft,
      audio: { enabled: true, volume: 65, loop: true },
      sections: {},
      tracks: {},
    },
  });
}

const hex = (v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const integer = (v: number, a: number, b: number) =>
  Number.isInteger(v) && v >= a && v <= b;
const own = (o: object, k: string) =>
  typeof k === "string" && Object.hasOwn(o, k);
const record = (v: unknown) =>
  !!v && typeof v === "object" && !Array.isArray(v);
const exact = (v: object, keys: string[]) =>
  record(v) &&
  Object.keys(v).length === keys.length &&
  keys.every((k) => own(v, k));
const bool = (v: unknown) => typeof v === "boolean";
export function validateCinema(m: Manifest) {
  const c = m.cinema!;
  if (m.motionTracks?.some((t) => Object.hasOwn(Object.prototype, t.id)))
    throw Error("Gunakan ID layer yang unik.");
  const { depth, interaction, advanced } = gates(m.master);
  if (
    !supportsCinema(m) ||
    !exact(c, [
      "heading",
      "body",
      "paper",
      "ink",
      "soft",
      "audio",
      "sections",
      "tracks",
    ]) ||
    !fonts.includes(c.heading) ||
    !fonts.includes(c.body) ||
    ![c.paper, c.ink, c.soft].every(hex) ||
    !record(c.sections) ||
    !record(c.tracks) ||
    !exact(c.audio, ["enabled", "loop", "volume"]) ||
    !bool(c.audio.enabled) ||
    !bool(c.audio.loop) ||
    !integer(c.audio.volume, 0, 100)
  )
    throw Error("Format, tipografi, palet atau audio sinematik tidak valid.");
  for (const [key, s] of Object.entries(c.sections)) {
    if (
      !own(motionSlots, key) ||
      !exact(s, Object.keys(defaultScene)) ||
      !["master", "solid", "gradient"].includes(s.fill) ||
      ![s.from, s.to, s.color].every(hex) ||
      !integer(s.angle, 0, 360) ||
      !own(transitions, s.transition) ||
      !integer(s.duration, 200, 3000) ||
      !easings.includes(s.curve) ||
      !["enter", "scroll"].includes(s.trigger) ||
      !integer(s.overlap, 10, 80) ||
      !own(effects, s.title) ||
      !own(effects, s.photo) ||
      !["still", "push", "pull", "drift"].includes(s.background) ||
      !integer(s.depth, -30, 30) ||
      !bool(s.camera) ||
      ![s.x, s.y, s.endX, s.endY].every((v) => integer(v, 0, 100)) ||
      ![s.zoom, s.endZoom].every((v) =>
        integer(v, 100, advanced ? 220 : 150),
      ) ||
      !own(atmospheres, s.particles) ||
      !integer(s.count, 1, 20) ||
      !integer(s.speed, 3, 24) ||
      !integer(s.radius, 2, 16) ||
      !integer(s.wind, -50, 50) ||
      !integer(s.light, 0, 60) ||
      !integer(s.shade, 0, 65)
    )
      throw Error("Pengaturan adegan tidak valid: " + key.slice(0, 32));
    if (
      !depth &&
      (s.camera ||
        s.depth ||
        s.light ||
        s.particles !== "none" ||
        s.transition === "curtain" ||
        s.trigger === "scroll")
    )
      throw Error(
        "Parallax, kamera, tirai, cahaya, partikel dan kontrol gulir mulai Alive.",
      );
    if (key === "cover" && (s.trigger === "scroll" || s.depth))
      throw Error("Sampul memakai waktu, bukan gulir.");
  }
  for (const [id, t] of Object.entries(c.tracks)) {
    const item = m.motionTracks?.find((q) => q.id === id);
    if (
      !item ||
      !exact(t, Object.keys(normalTrack)) ||
      !integer(t.rotation, -180, 180) ||
      !integer(t.depth, -30, 30) ||
      !own(looks, t.mask) ||
      !bool(t.hidden) ||
      !(t.link === "" || own(destinations, t.link)) ||
      typeof t.label !== "string" ||
      t.label.length > 40 ||
      !["time", "scroll"].includes(t.basedOn) ||
      !["art", "photo", "clock", "letter", "flower"].includes(t.source) ||
      (["clock", "letter", "flower"].includes(t.source) && !interaction) ||
      ((item.slot === "cover" || !depth) &&
        (t.depth || t.basedOn === "scroll")) ||
      (t.link &&
        (!interaction || item.slot === "cover" || item.slot === t.link))
    )
      throw Error("Lapisan, interaksi atau paket tidak sesuai.");
  }
}
export function checkBudget(m: Manifest) {
  const count = m.motionTracks?.length || 0;
  const particles = Object.values(m.cinema?.sections ?? {}).reduce(
    (n, s) => n + (s.particles === "none" ? 0 : s.count),
    0,
  );
  const sources = new Set(
    [
      m.asset,
      ...Object.values(m.sceneAssets ?? {}),
      ...Object.values(m.layers ?? {}).map((s) => s.asset),
      ...(m.motionTracks ?? []).map((t) => t.asset),
    ].filter(Boolean),
  );
  return {
    count,
    particles,
    sources,
    warn: count > 8 || particles > 60 || sources.size > 10,
  };
}
