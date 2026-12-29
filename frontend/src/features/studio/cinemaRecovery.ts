import { supportsCinema, type FilmDesign } from "./cinema";
import { validate } from "./manifest";
import { motionSlots, type MotionSlot } from "./motion";
import { panels, type Panel } from "./cinemaTools";

export type Session = {
  m: FilmDesign;
  series: string;
  slot: MotionSlot;
  selected: string;
  panel: Panel;
};
const key = "ryne:cinema-recovery-v1";
type Entry = Session & { time: number };
const identity = ({ m, series }: Session) =>
  JSON.stringify([series, m.master, m.name]);

function rows(): Entry[] {
  const raw = localStorage.getItem(key);
  let value;
  try {
    value = JSON.parse(raw ?? "[]");
  } catch {
    return [];
  }
  return Array.isArray(value)
    ? value.filter(
        (v) =>
          v?.m && typeof v.m.name === "string" && typeof v.series === "string",
      )
    : [];
}

// Ignore damaged or incomplete records independently, retaining the other recoverable designs.
export function recovered(): Session[] {
  try {
    return rows()
      .filter(({ m, series, slot, selected, panel }) => {
        try {
          if (
            !m.cinema ||
            m.schema !== 6 ||
            !supportsCinema(m) ||
            typeof series !== "string" ||
            !Object.hasOwn(motionSlots, slot) ||
            !Object.hasOwn(panels, panel) ||
            typeof selected !== "string"
          )
            return false;
          validate(m);
          return true;
        } catch {
          return false;
        }
      })
      .slice(0, 6);
  } catch {
    return [];
  }
}
export function checkpoint(s: Session) {
  const remaining = rows().filter((r) => identity(r) !== identity(s));
  localStorage.setItem(
    key,
    JSON.stringify([{ ...s, time: Date.now() }, ...remaining].slice(0, 6)),
  );
}
export function markSaved(m: FilmDesign, series: string) {
  try {
    const old = rows();
    const remaining = old.filter(
      (r) =>
        r.series !== series || r.m.master !== m.master || r.m.name !== m.name,
    );
    if (remaining.length !== old.length)
      localStorage.setItem(key, JSON.stringify(remaining));
  } catch {
    /* A manual save already succeeded. Never remove unrelated drafts. */
  }
}
export function storageError(err: unknown) {
  if (
    err instanceof DOMException &&
    (err.name === "QuotaExceededError" || err.name === "SecurityError")
  )
    return "Penyimpanan browser penuh atau diblokir. Ekspor ZIP sebelum keluar.";
  return err instanceof Error
    ? err.message
    : "Gagal menyimpan. Ekspor ZIP sebelum keluar.";
}
