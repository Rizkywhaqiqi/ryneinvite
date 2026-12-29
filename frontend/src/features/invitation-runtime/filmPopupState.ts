import type { InvitationContent } from "@/types";
import type { Destination } from "./sections";

/** Links are opt-in, from visible, non-hidden layers in the Beyond cinematic master. */
export function popupDestinations(c: InvitationContent, sections: Destination[]) {
  const targets = new Set<Destination>();
  if (c.theme.master !== "beyond" || c.theme.scene !== "aurora-film" || !c.theme.cinema)
    return targets;
  for (const track of c.theme.motionTracks ?? []) {
    const style = c.theme.cinema.tracks[track.id];
    if (!style?.link || style.hidden || track.slot === "cover" || track.slot === style.link)
      continue;
    if (track.slot !== "header" && !sections.includes(track.slot)) continue;
    if (sections.includes(style.link)) targets.add(style.link);
  }
  return targets;
}

export const openers = new WeakMap<HTMLDialogElement, HTMLElement>();
export function openFilmPopup(dialog: HTMLDialogElement, opener: HTMLElement) {
  if (dialog.open) return;
  openers.set(dialog, opener);
  dialog.showModal();
}

