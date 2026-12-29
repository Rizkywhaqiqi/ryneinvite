/** Coordinates are percentages of the uncut, square Little World v1 map.
 * Collision describes the playable foot position, not the full sprite.
 * The path is authored against the master illustration; variants must preserve it.
 */
export type Point = readonly [number, number];
export type Direction = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";
export const vectors: Record<Direction, Point> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};
export const spawn: Point = [54, 88];
export const speed = 14; // map percentage units per second, independent of refresh rate
const paths: Point[][] = [
  [[55, 91], [54, 88], [51, 86], [45, 84], [40, 81], [40, 78],
   [45, 75], [48, 72], [49, 68], [49, 64], [53, 60], [60, 56],
   [66, 54], [70, 51], [72, 48], [69, 44], [64, 42], [58, 43],
   [53, 42], [49, 39], [48, 35], [49, 31], [52, 27], [55, 23],
   [53, 20], [50, 18], [48, 15], [48, 13]],
  [[49, 39], [45, 38], [40, 39], [36, 40], [32, 39]],
  [[64, 42], [65, 38], [68, 34], [70, 30], [72, 29]],
  [[40, 78], [36, 78], [32, 78], [28, 77]],
];
const radius = 2.2;
function distanceSquared(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0]-a[0])*dx + (p[1]-a[1])*dy)/(dx*dx+dy*dy)));
  return (p[0]-a[0]-t*dx)**2 + (p[1]-a[1]-t*dy)**2;
}
export function canWalk(p: Point, collision = true) {
  if (!p.every(Number.isFinite) || p.some(n => n < 6 || n > 94)) return false;
  return !collision || paths.some(path => path.slice(1).some((b,i) =>
    distanceSquared(p, path[i], b) <= radius ** 2));
}
/** Substep collision prevents tunnelling even after a frame stall. */
export function moveFoot(p: Point, dx: number, dy: number, collision = true): Point {
  if (!canWalk(p, collision) || !Number.isFinite(dx) || !Number.isFinite(dy)) return p;
  const length = Math.hypot(dx, dy);
  if (!length) return p;
  const count = Math.ceil(length / .35);
  let at = p;
  for (let i = 0; i < count; i++) {
    const next: Point = [at[0] + dx/count, at[1] + dy/count];
    if (!canWalk(next, collision)) break;
    at = next;
  }
  return at;
}
export function cameraOffset(n: number, scale: number) {
  return Math.max(0, Math.min(scale - 1, n / 100 * scale - .5)) / scale * -100;
}
/** Bounded grid BFS, only across connected walkable cells. A tap on water/
 * a building is rejected rather than teleporting to a nearby valid point. */
export function findRoute(from: Point, to: Point, collision = true): Point[] {
  if (!canWalk(from, collision) || !canWalk(to, collision)) return [];
  const round = (p: Point): Point => [Math.round(p[0]), Math.round(p[1])];
  const start = round(from), end = round(to);
  if (!canWalk(start, collision) || !canWalk(end, collision)) return [];
  const key = (p: Point) => p[1]*101+p[0];
  const startKey = key(start), endKey = key(end);
  const prev = new Int32Array(10201).fill(-1);
  const queue = [startKey];
  prev[startKey] = startKey;
  for (let i=0; i<queue.length && prev[endKey]===-1; i++) {
    const k = queue[i], p: Point = [k%101, Math.floor(k/101)];
    for (const [dx,dy] of Object.values(vectors)) {
      const n: Point = [p[0]+dx,p[1]+dy], nk=key(n);
      if (!canWalk(n,collision) || prev[nk] !== -1) continue;
      prev[nk] = k; queue.push(nk);
    }
  }
  if (prev[endKey] === -1) return [];
  const result: Point[] = [];
  for (let k=endKey; k!==startKey; k=prev[k]) result.push([k%101,Math.floor(k/101)]);
  result.push(start);
  return result.reverse();
}
