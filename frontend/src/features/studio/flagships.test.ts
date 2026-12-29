import { describe, expect, it } from "vitest";
import { flagships, flagshipSlugs } from "./flagships";
import { validate, variation } from "./manifest";
import { exportPack, importPack } from "./pack";
import { checkBudget } from "./cinema";

describe("launch collection", () => {
  it("contains one unique design per tier and only declarative configuration", async () => {
    expect(flagships.map(m => m.master)).toEqual(Object.keys(flagshipSlugs));
    for (const m of flagships) {
      expect(validate(m)).toBe(m);
      expect(checkBudget(m).warn).toBe(false);
      expect(await importPack(new File([await exportPack(m)], "launch.zip"))).toEqual(m);
      const t = variation(m, 1);
      expect(t.tier).toBe(m.master);
      expect(t.defaultContent.cover).toBeUndefined();
      expect(t.defaultContent.theme?.cinema).toEqual(m.cinema);
      expect(t.manifest).not.toBe(m);
    }
  });
  it("keeps the object sources and popup links exclusive to Beyond", () => {
    const m = structuredClone(flagships[3]);
    expect(Object.values(m.cinema!.tracks).map(t => t.link)).toEqual(["schedule", "rsvp", "guestbook"]);
    const essential = structuredClone(flagships[0]);
    essential.cinema!.tracks["sprig-left"].source = "clock";
    expect(() => validate(essential)).toThrow();
  });
});
