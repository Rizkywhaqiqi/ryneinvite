import { CATEGORIES } from "@/config/site";
import type { Template } from "@/types";

export function eventFor(t: Template, slug?: string | null) {
  const categories = CATEGORIES.filter((c) => t.categoryIds.includes(c.id));
  return (
    categories.find((c) => c.slug === slug) ??
    categories.find((c) => c.id === t.categoryIds[0]) ??
    categories[0]
  );
}
export function linksFor(t: Template, slug?: string | null) {
  const event = eventFor(t, slug);
  const query = new URLSearchParams({ event: event.slug });
  return {
    event,
    detail: `/templates/${t.slug}?${query}`,
    preview: `/preview/${t.slug}?${query}`,
    start: `/app/invitations/new?template=${encodeURIComponent(t.slug)}&${query}`,
  };
}

export type Trial = {
  nameA: string;
  nameB: string;
  date: string;
  image: string;
};
export const emptyTrial: Trial = { nameA: "", nameB: "", date: "", image: "" };
export function trialTitle(t: Trial, category: string, label: string) {
  return category === "cat-wedding" || category === "cat-engagement"
    ? [t.nameA.trim(), t.nameB.trim()].filter(Boolean).join(" & ")
    : t.nameA.trim()
      ? label + " " + t.nameA.trim()
      : "";
}

const trialKey = "ryne:trial";
export function prepareTrial(start: string, values: Trial) {
  sessionStorage.setItem(trialKey, JSON.stringify({ start, values }));
}
export function readTrial(start: string): Trial | undefined {
  try {
    const trial = JSON.parse(sessionStorage.getItem(trialKey) ?? "null");
    if (trial?.start === start) return trial.values;
  } catch {
    /* Blocked storage allows standard creation. */
  }
}
export function clearTrial() {
  try {
    sessionStorage.removeItem(trialKey);
  } catch {
    /* optional */
  }
}
