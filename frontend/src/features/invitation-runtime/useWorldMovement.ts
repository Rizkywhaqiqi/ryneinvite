import { useEffect, useRef, useState, type RefObject } from "react";
import { canWalk, findRoute, moveFoot, speed, vectors, type Direction, type Point } from "./worldNavigation";

export function useWorldMovement(initial: Point, collision: boolean, host: RefObject<HTMLElement | null>) {
  const [position, setPosition] = useState(initial);
  const [moving, setMoving] = useState(false);
  const [facing, setFacing] = useState<Direction>("ArrowDown");
  const foot = useRef(initial);
  const held = useRef<Direction | null>(null);
  const route = useRef<Point[]>([]);
  const frame = useRef(0);
  const last = useRef(0);
  const update = (next: Point) => {
    if (next[0] === foot.current[0] && next[1] === foot.current[1]) return false;
    foot.current = next;
    setPosition(next);
    return true;
  };
  const stop = () => {
    held.current = null;
    route.current = [];
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    last.current = 0;
    setMoving(false);
  };
  const tick = (now: number) => {
    frame.current = 0;
    // First frame establishes a clock; zero delta must not report a blocked step.
    if (!last.current) {
      last.current=now;
      frame.current=requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min(.05, (now-last.current)/1000);
    last.current = now;
    if (held.current) {
      const [dx,dy] = vectors[held.current];
      const advanced=update(moveFoot(foot.current,dx*speed*dt,dy*speed*dt,collision));
      setMoving(advanced);
      if (!advanced) { frame.current=0; last.current=0; return; }
    } else if (route.current.length) {
      let remaining = speed * dt;
      while (remaining > 0.00001 && route.current.length) {
        const target = route.current[0];
        const dx=target[0]-foot.current[0],dy=target[1]-foot.current[1];
        const distance=Math.hypot(dx,dy);
        if (distance < .00001) { route.current.shift(); continue; }
        const amount=Math.min(remaining,distance);
        const direction = Math.abs(dx)>Math.abs(dy) ? dx>0?"ArrowRight":"ArrowLeft" : dy>0?"ArrowDown":"ArrowUp";
        setFacing(direction);
        const next=moveFoot(foot.current,dx/distance*amount,dy/distance*amount,collision);
        if (!update(next)) { stop(); return; }
        if (amount===distance) {
          if (Math.hypot(next[0]-target[0],next[1]-target[1])>0.00001) { stop(); return; }
          update(target);
          route.current.shift();
        }
        remaining -= amount;
      }
      setMoving(route.current.length>0);
    }
    if (held.current || route.current.length) frame.current=requestAnimationFrame(tick);
    else { last.current=0; setMoving(false); }
  };
  const begin = (dir: Direction) => {
    if (held.current===dir) return;
    stop();
    held.current=dir;
    setFacing(dir);
    const [dx,dy]=vectors[dir];
    setMoving(update(moveFoot(foot.current,dx*1.1,dy*1.1,collision)));
    frame.current=requestAnimationFrame(tick);
  };
  const end = (dir: Direction) => { if (held.current===dir) stop(); };
  const tap = (p: Point) => {
    stop();
    if (!canWalk(p,collision)) return;
    route.current=findRoute(foot.current,p,collision);
    if (route.current.length) frame.current=requestAnimationFrame(tick);
  };
  const step = (dir: Direction) => {
    stop(); setFacing(dir);
    const [dx,dy]=vectors[dir];
    update(moveFoot(foot.current,dx*1.1,dy*1.1,collision));
  };
  useEffect(() => {
    const blur = () => { held.current=null; route.current=[]; cancelAnimationFrame(frame.current); frame.current=0; last.current=0; setMoving(false); };
    const doc=host.current?.ownerDocument ?? document;
    const win=doc.defaultView ?? window;
    const visibility = () => { if(doc.hidden) blur(); };
    win.addEventListener("blur",blur);
    doc.addEventListener("visibilitychange",visibility);
    return () => {
      cancelAnimationFrame(frame.current);
      win.removeEventListener("blur",blur);
      doc.removeEventListener("visibilitychange",visibility);
    };
  }, [host]);
  return {position, moving, facing, begin, end, tap, step, stop};
}
