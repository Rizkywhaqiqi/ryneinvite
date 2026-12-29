import { describe, expect, it } from "vitest";
import { canWalk, cameraOffset, findRoute, moveFoot, spawn, vectors } from "./worldNavigation";

describe("Little World navigation", () => {
  it("allows four cardinal directions on the path", () => {
    const p = [54,88] as const;
    for (const [dx,dy] of Object.values(vectors)) {
      const next=moveFoot(p,dx,dy);
      expect(next).not.toEqual(p);
      expect(canWalk(next)).toBe(true);
    }
  });
  it("blocks sea, pond, the chapel and flower garden", () => {
    for (const p of [[4,50],[82,70],[23,23],[35,51]] as const)
      expect(canWalk(p)).toBe(false);
  });
  it("checks all substeps, never jumps through obstacles", () => {
    const end=moveFoot(spawn,35,0);
    expect(canWalk(end)).toBe(true);
    expect(end[0]).toBeLessThan(60);
    expect(moveFoot(end,35,0)).toEqual(end);
  });
  it("finds a connected route to each landmark and refuses blocked taps", () => {
    for (const target of [[32,39],[72,29],[59,43],[32,78],[49,68],[48,15]] as const) {
      const route=findRoute(spawn,target);
      expect(route.length).toBeGreaterThan(0);
      expect(route.at(-1)).toEqual(target);
      let previous=spawn;
      for(const p of route) {
        expect(canWalk(p)).toBe(true);
        const walked=moveFoot(previous,p[0]-previous[0],p[1]-previous[1]);
        expect(Math.hypot(walked[0]-p[0],walked[1]-p[1])).toBeLessThan(.001);
        previous=p;
      }
    }
    expect(findRoute(spawn,[82,70])).toEqual([]);
  });
  it("clamps camera at world edges without exposing outside the map", () => {
    const s=1.42;
    expect(cameraOffset(0,s)).toBeCloseTo(0);
    expect(cameraOffset(100,s)).toBeCloseTo(-100*(s-1)/s);
    expect(cameraOffset(50,s)).toBeCloseTo(-50*(s-1)/s);
    expect(cameraOffset(73,1)).toBeCloseTo(0);
  });
  it("preserves movement on the older unrestricted generic map",()=>{
    expect(moveFoot([50,80],0,-10,false)[1]).toBeCloseTo(70);
  });
});
