import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { masters, cinematicBeyond } from "./library";
import { validate, variation } from "./manifest";
import { exportPack, importPack } from "./pack";
import {
  defaultScene,
  normalTrack,
  supportsCinema,
  upgradeCinema,
  checkBudget,
  type FilmDesign,
} from "./cinema";
import { motionSlots, presets, MAX_TRACKS, MAX_FRAMES } from "./motion";

const eligible = masters.filter(supportsCinema);
function sample(name: string): FilmDesign {
  return JSON.parse(
    readFileSync(
      "../docs/template-system/v6/" + name.replaceAll(" ", "-") + ".json",
      "utf8",
    ),
  );
}
describe("Cinematic Studio v6", () => {
  it("upgrades a copy and preserves prior authoring work and minimum tiers", () => {
    expect(eligible.map((m) => m.master)).toEqual([
      "essential",
      "alive",
      "story",
      "beyond",
    ]);
    for (const master of masters) {
      expect(validate(master)).toBe(master);
      if (!supportsCinema(master)) {
        expect(() => upgradeCinema(master)).toThrow();
        continue;
      }
      const m = upgradeCinema(master);
      expect(validate(m).master).toBe(master.master);
      expect(m.sceneAssets).toEqual(master.sceneAssets);
      expect(m.layers).not.toBe(master.layers);
      expect(master.cinema).toBeUndefined();
      expect(upgradeCinema(m)).toEqual(m);
    }
    const legacy = sample("Ivory Motion");
    expect(validate(upgradeCinema(legacy)).motionTracks).toEqual(
      legacy.motionTracks,
    );
  });
  for (const { name } of eligible) {
    it(
      "round trips " +
        name +
        " through the ZIP format without embedding customer data",
      async () => {
        const m = sample(name);
        const zip = await exportPack(m);
        expect(await importPack(new File([zip], "demo.zip"))).toEqual(m);
        const published = variation(m, 4);
        expect(published.tier).toBe(m.master);
        expect(published.defaultContent.theme?.cinema).toEqual(m.cinema);
        expect(published.defaultContent.theme?.cinema).not.toBe(m.cinema);
        expect(published.defaultContent.music?.enabled).toBe(true);
        expect(published.defaultContent.cover).toBeUndefined();
      },
    );
  }
  it("preserves both zoom transitions across export and import", async () => {
    const m = sample("Pawiwahan Agung");
    expect(m.cinema.sections.cover?.transition).toBe("zoomDeep");
    expect(m.cinema.sections.schedule?.transition).toBe("zoomIn");
    expect(validate(m)).toBe(m);
    expect(await importPack(new File([await exportPack(m)], "zoom.zip"))).toEqual(m);
  });
  it("limits independent inside backgrounds to eligible v6 cinema tiers", () => {
    for (const master of eligible) {
      const m = upgradeCinema(master);
      m.layers!.header = { ...m.layers!.cover!, asset: "a".repeat(64) };
      expect(() => validate(m, () => false)).toThrow();
      if (master.master === "essential") {
        expect(() => validate(m, () => true)).toThrow();
      } else {
        expect(validate(m, () => true)).toBe(m);
      }
      const old = structuredClone(master);
      old.layers!.header = m.layers!.header;
      expect(() => validate(old, () => true)).toThrow();
    }
  });
  it("validates exact shapes and scoped destinations", () => {
    const m = sample(cinematicBeyond.name);
    for (const input of [
      { audio: null },
      { audio: { ...m.cinema.audio, volume: 101 } },
      { heading: "url(asset)" },
      { ink: "red" },
      { script: "alert(1)" },
      { sections: null },
      { sections: { unknown: defaultScene } },
      { tracks: { absent: normalTrack } },
    ]) {
      expect(() =>
        validate({ ...m, cinema: { ...m.cinema, ...input } } as FilmDesign),
      ).toThrow();
    }
    for (const bad of [
      { count: 21 },
      { particles: "__proto__" },
      { duration: 0 },
      { background: "external" },
      { transition: "constructor" },
      { x: -1 },
      { endZoom: 221 },
      { light: 61 },
      { onClick: "script" },
      { depth: Infinity },
    ]) {
      expect(() =>
        validate({
          ...m,
          cinema: {
            ...m.cinema,
            sections: { schedule: { ...defaultScene, ...bad } },
          },
        } as FilmDesign),
      ).toThrow();
    }
    for (const bad of [
      { link: "schedule" },
      { link: "javascript:0" },
      { label: "a".repeat(41) },
      { mask: "url(blob:png)" },
      { basedOn: "touch" },
      { hidden: 0 },
    ]) {
      expect(() =>
        validate({
          ...m,
          cinema: { ...m.cinema, tracks: { leaf: { ...normalTrack, ...bad } } },
        } as FilmDesign),
      ).toThrow();
    }
  });
  it("denies forged paid settings, game manifests, cover scroll and unreachable links", () => {
    for (const { name, master } of eligible) {
      const m = sample(name);
      if (master !== "beyond") {
        m.cinema.tracks.leaf.link = "rsvp";
        expect(() => validate(m)).toThrow();
      }
      const cover = sample(name);
      cover.cinema.sections.cover!.trigger = "scroll";
      expect(() => validate(cover)).toThrow();
    }
    for (const bad of [
      { depth: 1 },
      { camera: true },
      { particles: "petal" },
      { light: 1 },
      { trigger: "scroll" },
      { transition: "curtain" },
    ]) {
      const m = sample("Ivory Editorial");
      Object.assign(m.cinema.sections.schedule!, bad);
      expect(() => validate(m)).toThrow();
    }
    const quick = sample("Ivory Editorial");
    quick.cinema.tracks.leaf.depth = -4;
    expect(() => validate(quick)).toThrow();
    expect(() =>
      validate({
        ...sample("Aurora Lakeside"),
        family: "game",
        scene: "pixel",
      }),
    ).toThrow();
  });
  it("fits all scene settings and a full timeline into a bounded v6 pack", async () => {
    const m = upgradeCinema(cinematicBeyond);
    for (const slot of Object.keys(motionSlots))
      Object.assign(m.cinema.sections, {
        [slot]: { ...defaultScene, particles: "leaf", count: 12 },
      });
    for (let i = 0; i < MAX_TRACKS; i++) {
      const id = "track-" + i;
      m.motionTracks.push({
        id,
        slot: "schedule",
        asset: "",
        left: 22,
        top: 44,
        size: 16,
        duration: 4000,
        delay: 500,
        repeat: "loop",
        easing: "ease-out",
        frames: Array.from({ length: MAX_FRAMES }, (_, j) => ({
          ...presets.float[0],
          at: Math.round((100 * j) / (MAX_FRAMES - 1)),
        })),
      });
      m.cinema.tracks[id] = { ...normalTrack };
    }
    expect(checkBudget(m).warn).toBe(true);
    expect((await exportPack(m)).size).toBeLessThan(32768);
  });
});
