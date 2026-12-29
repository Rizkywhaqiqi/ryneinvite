import { flagships } from "@/features/studio/flagships";
import type { Template } from "@/types";
import {
  validate,
  variation,
  type Manifest,
} from "@/features/studio/manifest";
import { read, write } from "@/features/shop/rules";
import { db, persist } from "./mock/store";

function saveVersions(templates: Template[]) {
  const previous = db.templates;
  db.templates = templates;
  try {
    persist(true);
  } catch (error) {
    db.templates = previous;
    throw error;
  }
}

export const studioService = {
  drafts() {
    const drafts = read<{ m: Manifest; series: string }[]>("studio-shelf", []);
    return Array.isArray(drafts)
      ? drafts.filter(
          (d) =>
            d?.m &&
            typeof d.m.name === "string" &&
            typeof d.series === "string",
        )
      : [];
  },
  draft(): Manifest {
    const first = studioService.drafts()[0];
    try {
      return validate(first?.m ?? read("studio-draft", structuredClone(flagships[0])));
    } catch {
      return structuredClone(flagships[0]);
    }
  },
  series() {
    const first = studioService.drafts()[0];
    if (
      first?.series &&
      db.templates.some(
        (t) => t.series === first.series && t.tier === first.m.master,
      )
    ) {
      try {
        validate(first.m);
        return first.series;
      } catch {
        return "";
      }
    }
    return "";
  },
  saveDraft(m: Manifest, series = "") {
    const rest = studioService
      .drafts()
      .filter(
        (d) =>
          d.series !== series || d.m.master !== m.master || d.m.name !== m.name,
      );
    write("studio-shelf", [{ m: validate(m), series }, ...rest].slice(0, 30));
  },
  assets() {
    try {
      return Object.keys(localStorage)
        .filter((k) => /^ryne:art:[a-f0-9]{64}$/.test(k))
        .map((k) => k.slice(9));
    } catch {
      return [];
    }
  },
  async versions(): Promise<Template[]> {
    return structuredClone(
      db.templates.filter((t) => t.id.startsWith("studio-") && t.manifest),
    );
  },
  async publish(m: Manifest, series?: string) {
    const version = db.meta.nextId;
    const next = variation(m, version);
    if (
      series &&
      db.templates.some((t) => t.series === series && t.tier !== m.master)
    )
      throw Error(
        "Paket minimum seri tidak boleh berubah. Duplikasi desain untuk mengganti paket.",
      );
    if (series && !db.templates.some((t) => t.series === series && t.manifest))
      throw Error("Seri desain tidak ditemukan.");
    next.series = series || next.id;
    const templates = db.templates.map((t) =>
      t.series === next.series && t.status === "published"
        ? { ...t, status: "archived" as const }
        : t,
    );
    db.meta.nextId++;
    try {
      saveVersions([next, ...templates]);
    } catch (error) {
      db.meta.nextId = version;
      throw error;
    }
    return structuredClone(next);
  },
  async archive(id: string) {
    const current = db.templates.find(
      (t) => t.id === id && t.manifest && t.status === "published",
    );
    if (!current) throw Error("Versi desain tidak tersedia.");
    saveVersions(
      db.templates.map((t) =>
        t === current ? { ...t, status: "archived" } : t,
      ),
    );
  },
};
