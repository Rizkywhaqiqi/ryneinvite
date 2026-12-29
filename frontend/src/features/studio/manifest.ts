import { validateCinema, type Cinema } from "./cinema";
import { validateMotion, type MotionTrack } from "./motion";
import type { Template, InvitationContent } from "@/types";
import { PACKAGES, CATEGORIES } from "@/config/site";
import {
  MASTER_VERSION,
  sceneSlots,
  webpSize,
  checkRatio,
  type SceneAssets,
} from "./assetSpec";

import {
  supportsScene,
  slots,
  isLayer,
  type Layers,
  type Scene,
} from "./models";
import { masterArt, type Edition } from "./signature";
export type Manifest = {
  edition?: Edition;
  schema: 1 | 2 | 3 | 4 | 5 | 6;
  cinema?: Cinema;
  motionTracks?: MotionTrack[];
  masterVersion?: "1";
  sceneAssets?: SceneAssets;
  scene?: Scene;
  layers?: Layers;
  titleScale?: number;
  worldTitle?: string;
  start?: InvitationContent["theme"]["start"];
  family?: "cinematic" | "game";
  name: string;
  master: Template["tier"];
  category: string;
  palette: Template["themeId"];
  accent: string;
  motion: "soft" | "full";
  asset: string;
};
export const starter: Manifest = {
  schema: 2,
  family: "cinematic",
  name: "Senja di taman",
  master: "alive",
  category: "cat-wedding",
  palette: "sage",
  accent: "#be9e65",
  motion: "full",
  asset: "",
};

export function artwork(id?: string) {
  return id && /^[a-f0-9]{64}$/.test(id)
    ? localStorage.getItem("ryne:art:" + id)
    : null;
}
export const familyFor = (master: Manifest["master"], scene?: Scene) =>
  (master === "beyond" && scene !== "aurora-film") || master === "infinity"
    ? "game"
    : "cinematic";
export function validate(
  m: Manifest,
  available: (id: string) => unknown = artwork,
) {
  if (m?.schema === 6) {
    if (!Object.hasOwn(m, "cinema") && m.master !== "essential")
      throw Error(
        "Manifest v6 di luar Essential harus menyertakan pengaturan sinematik.",
      );
    validateMotion(m.motionTracks, available);
    if (Object.hasOwn(m, "cinema")) validateCinema(m);
  }
  if (m?.schema === 5 || m?.schema === 6) {
    const spec = sceneSlots(m.scene, m.edition);
    if (
      m.masterVersion !== MASTER_VERSION ||
      !m.sceneAssets ||
      Array.isArray(m.sceneAssets) ||
      typeof m.sceneAssets !== "object"
    )
      throw Error("Versi master atau slot aset tidak valid.");
    for (const [key, id] of Object.entries(m.sceneAssets)) {
      if (
        !Object.hasOwn(spec, key) ||
        typeof id !== "string" ||
        !/^[a-f0-9]{64}$/.test(id) ||
        !available(id)
      )
        throw Error("Slot aset master tidak valid: " + key.slice(0, 30));
      const value = available(id);
      if (typeof value === "string")
        checkRatio(key as keyof SceneAssets, ...webpSize(value), m.edition);
    }
  }
  if (m?.schema === 4 || m?.schema === 5 || m?.schema === 6) {
    if (!supportsScene(m.master, m.scene))
      throw Error("Model tidak cocok dengan paket minimum.");
    if (
      !m.layers ||
      Array.isArray(m.layers) ||
      !m.layers.cover ||
      typeof m.titleScale !== "number" ||
      !Number.isInteger(m.titleScale) ||
      m.titleScale < 80 ||
      m.titleScale > 120
    )
      throw Error("Periksa lapisan sampul dan ukuran judul (80–120%).");
    for (const [key, v] of Object.entries(m.layers)) {
      if (
        !Object.hasOwn(slots, key) ||
        (key === "header" && (m.schema !== 6 || !m.cinema)) ||
        !isLayer(v) ||
        (key === "map" && (m.family !== "game" || m.scene === "aurora-walk")) ||
        (key === "cover" && v.asset) ||
        (v.asset && !available(v.asset))
      )
        throw Error(
          "Latar atau aset bagian " + key.slice(0, 30) + " tidak valid.",
        );
      if (key === "map" && m.schema === 5 && m.scene === "little") {
        if (v.focus !== 50 || v.zoom !== 100 || v.blur !== 0 || v.glare !== 0)
          throw Error(
            "Geometri peta v5 harus tetap agar jalur karakter sesuai.",
          );
        const value = v.asset && available(v.asset);
        if (typeof value === "string" && value)
          checkRatio("map", ...webpSize(value));
      }
      if (m.master === "essential" && (key !== "cover" || v.blur || v.glare))
        throw Error("Latar per bagian, efek buram dan kilau mulai Alive.");
    }
  }
  const game =
    m?.schema === 3 ||
    ((m?.schema === 4 || m?.schema === 5 || m?.schema === 6) &&
      m.family === "game");

  if (
    !m ||
    Object.keys(m).sort().join() !==
      [
        ...Object.keys(starter),
        ...(Object.hasOwn(m, "edition") ? ["edition"] : []),
        ...(m.schema >= 4 ? ["scene", "layers", "titleScale"] : []),
        ...(m.schema >= 5 ? ["masterVersion", "sceneAssets"] : []),
        ...(m.schema === 6 ? ["motionTracks"] : []),
        ...(m.schema === 6 && Object.hasOwn(m, "cinema") ? ["cinema"] : []),
        ...(game ? ["worldTitle", "start"] : []),
      ]
        .filter((k) => m.schema !== 1 || k !== "family")
        .sort()
        .join() ||
    Object.entries(m).some(
      ([k, v]) =>
        k !== "schema" &&
        !(m.schema >= 4 && ["layers", "titleScale"].includes(k)) &&
        !(m.schema >= 5 && k === "sceneAssets") &&
        !(m.schema === 6 && ["motionTracks", "cinema"].includes(k)) &&
        typeof v !== "string",
    ) ||
    (Object.hasOwn(m, "edition") &&
      (m.edition !== "signature-1" ||
        (m.master === "infinity"
          ? m.schema !== 5
          : m.schema !== 6 || !m.cinema || m.family !== "cinematic"))) ||
    ![1, 2, 3, 4, 5, 6].includes(m.schema) ||
    (m.schema !== 1 && m.family !== familyFor(m.master, m.scene)) ||
    (game &&
      (m.family !== "game" ||
        !m.worldTitle ||
        !/^[\p{L}\p{N} .&'-]{3,40}$/u.test(m.worldTitle.trim()) ||
        !["opening", "schedule", "gallery", "rsvp"].includes(m.start ?? ""))) ||
    typeof m.name !== "string" ||
    !/^[\p{L}\p{N} .&'-]{3,48}$/u.test(m.name.trim()) ||
    !PACKAGES.some((p) => p.code === m.master) ||
    !CATEGORIES.some((c) => c.id === m.category) ||
    !["sage", "royal", "editorial"].includes(m.palette) ||
    !/^#[a-f\d]{6}$/i.test(m.accent) ||
    !["soft", "full"].includes(m.motion) ||
    typeof m.asset !== "string" ||
    (m.asset && (!/^[a-f0-9]{64}$/.test(m.asset) || !available(m.asset)))
  )
    throw Error(
      "Periksa nama (3–48 karakter), master, kategori, warna, gerak, aset lokal dan pilihan permainan.",
    );
  return m;
}
export function variation(m: Manifest, version: number): Template {
  validate(m);
  const theme: InvitationContent["theme"] = {
    ...(m.edition ? { edition: m.edition } : {}),
    palette: m.palette,
    fontHeading: m.cinema?.heading ?? "Playfair Display",
    fontBody: m.cinema?.body ?? "DM Sans",
    accent: m.accent,
    master: m.master,
    motion: m.motion,
    asset: m.asset,
    ...(m.schema >= 4
      ? {
          ...m.layers!.cover,
          asset: m.asset,
          scene: m.scene,
          titleScale: m.titleScale,
          layers: structuredClone(m.layers),
        }
      : {}),
    ...(m.schema >= 5
      ? {
          masterVersion: m.masterVersion,
          sceneAssets: structuredClone(m.sceneAssets),
        }
      : {}),
    ...(m.cinema ? { cinema: structuredClone(m.cinema) } : {}),
    ...(m.schema === 6
      ? { motionTracks: structuredClone(m.motionTracks) }
      : {}),
    ...(m.worldTitle
      ? { worldTitle: m.worldTitle?.trim(), start: m.start }
      : {}),
  };
  return {
    manifest: structuredClone(m),
    id: "studio-" + version,
    slug: "studio-" + version,
    name: m.name,
    version: String(version),
    categoryIds: [m.category],
    thumbnail: m.scene
      ? masterArt(m, true)
      : CATEGORIES.find((c) => c.id === m.category)!.thumbnail,
    style: "Modern",
    palette: [m.accent],
    tier: m.master,
    featured: false,
    isNew: true,
    status: "published",
    capabilities: [
      "rsvp",
      "music",
      "guestbook",
      ...(m.master === "essential" ? [] : ["story", "gift", "video"]),
    ],
    themeId: m.palette,
    defaultContent: {
      theme,
      ...(m.cinema
        ? { music: { enabled: m.cinema.audio.enabled, url: "", title: "" } }
        : {}),
    },
    createdAt: new Date().toISOString(),
  };
}
export async function upload(file: File, slot?: keyof SceneAssets | "map", edition?: Edition) {
  if (
    file.size > 2_000_000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error("Pilih JPG, PNG atau WebP hingga 2 MB.");
  const bytes = await file.arrayBuffer();
  const head = Array.from(new Uint8Array(bytes, 0, Math.min(12, file.size)));
  const magic = (...v: number[]) => v.every((x, i) => head[i] === x);
  if (
    !magic(255, 216, 255) &&
    !magic(137, 80, 78, 71, 13, 10, 26, 10) &&
    !(magic(82, 73, 70, 70) && String.fromCharCode(...head.slice(8)) === "WEBP")
  )
    throw Error("Format gambar tidak valid.");
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const id = Array.from(new Uint8Array(hash), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
  if (!artwork(id)) {
    const img = await createImageBitmap(file);
    try {
      if (slot) checkRatio(slot, img.width, img.height, edition);
      if (img.width * img.height > 16000000)
        throw Error("Resolusi melebihi 16 MP.");
      const ratio = Math.min(1, 1024 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      canvas
        .getContext("2d")!
        .drawImage(img, 0, 0, canvas.width, canvas.height);
      const result = canvas.toDataURL("image/webp", 0.78);
      if (result.length > 400000)
        throw Error("Gunakan gambar lebih sederhana.");
      localStorage.setItem("ryne:art:" + id, result);
    } finally {
      img.close();
    }
  }
  if (slot) checkRatio(slot, ...webpSize(artwork(id)!), edition);
  return id;
}

export function coverFor(t: Template, categoryId?: string) {
  if (t.manifest?.scene) return masterArt(t.manifest);
  if (categoryId && t.categoryIds.includes("cat-wedding")) {
    if (["cat-khitanan", "cat-birthday"].includes(categoryId)) {
      const birthday = categoryId === "cat-birthday";
      const cover = {
        essential: birthday ? "angkasa" : "hilal",
        alive: "telaga",
        story: birthday ? "telaga" : "hilal",
        beyond: "angkasa",
        infinity: "astara",
      }[t.tier];
      return "/covers/" + cover + ".svg";
    }
    if (!["cat-wedding", "cat-engagement"].includes(categoryId))
      return (
        CATEGORIES.find((c) => c.id === categoryId)?.thumbnail ?? t.thumbnail
      );
  }
  return t.thumbnail;
}
export function thumbnail(t: Template, width: number, categoryId?: string) {
  const source = t.manifest?.edition && width <= 640 ? t.thumbnail : coverFor(t, categoryId);
  return (
    artwork(t.manifest?.asset) ??
    (source.startsWith("data:") || source.startsWith("/")
      ? source
      : source + "&w=" + width)
  );
}
