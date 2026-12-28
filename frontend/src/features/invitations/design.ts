import type { InvitationContent, Template } from "@/types";

import { destinations } from "../invitation-runtime/sections";
import { isLayer } from "../studio/models";
export const adjustments = [
  ["titleScale", "Ukuran judul", 80, 120, 100],
  ["zoom", "Perbesar foto", 100, 200, 100],
  ["focus", "Posisi vertikal foto", 0, 100, 50],
  ["blur", "Latar buram", 0, 16, 0],
  ["glare", "Kilau cahaya", 0, 50, 0],
] as const;

export function checkPersonalization(
  c: InvitationContent,
  plan: Template["tier"],
  previous?: InvitationContent,
) {
  for (const [key, layer] of Object.entries(c.backgrounds ?? {})) {
    if (plan === "essential")
      throw Error("Latar tiap bagian tersedia mulai Alive.");
    if (
      !Object.hasOwn(destinations, key) ||
      !layer ||
      !(
        layer.source === "cover" ||
        (Number.isInteger(layer.source) &&
          layer.source >= 0 &&
          layer.source < 20)
      )
    )
      throw Error("Periksa sumber latar.");
    const { source: _, ...props } = layer;
    if (!isLayer({ asset: "", ...props }))
      throw Error("Periksa pengaturan latar.");
  }
  for (const [key, label, min, max] of adjustments) {
    const v = c.theme[key];
    if (v === undefined) continue;
    if (!Number.isFinite(v) || v < min || v > max)
      throw Error(label + " di luar batas.");
    if (
      plan === "essential" &&
      (key === "blur" || key === "glare") &&
      v &&
      v !== previous?.theme[key]
    )
      throw Error("Latar buram dan kilau tersedia mulai Alive.");
  }
  if (
    plan === "essential" &&
    c.music.url &&
    c.music.url !== previous?.music.url
  )
    throw Error("Unggah lagu mulai paket Alive.");
}

// Copy the new design, retaining only the customer's sizing and photo adjustments.
export function applyDesign(
  c: InvitationContent,
  previousCover: string | undefined,
  next: InvitationContent,
) {
  if (c.cover.image === previousCover)
    c.cover = { ...c.cover, image: next.cover.image };
  const theme = { ...next.theme };
  for (const [key] of adjustments)
    if (c.theme[key] !== undefined) theme[key] = c.theme[key];
  c.theme = theme;
}
