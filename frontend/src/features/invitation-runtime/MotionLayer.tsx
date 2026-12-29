import { useEffect, useRef } from "react";
import type { InvitationContent } from "@/types";
import { artwork } from "../studio/manifest";
import { keyframes, timing, type MotionSlot, type MotionTrack } from "../studio/motion";
import "./decorative-motion.css";

export function MotionAsset({ track, soft = false, time }: { track: MotionTrack; soft?: boolean; time?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const manual = time !== undefined;
  useEffect(() => {
    const el = ref.current;
    const win = el?.ownerDocument.defaultView;
    if (!el || !win || !el.animate) return;
    const media = win.matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;
    let visible = false;
    function sync() {
      const a = animation.current;
      if (!a || manual) return;
      if (visible && !el!.ownerDocument.hidden) {
        if (a.playState !== "finished") a.play();
      } else a.pause();
    }
    function setup() {
      animation.current?.cancel();
      animation.current = null;
      if (soft || media.matches) return;
      const a = el!.animate(keyframes(track), timing(track));
      animation.current = a;
      a.pause();
      if (!manual) sync();
    }
    setup();
    if (!manual) {
      if (typeof win.IntersectionObserver === "function") {
        observer = new win.IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
        observer.observe(el);
      } else { visible = true; sync(); }
      el.ownerDocument.addEventListener("visibilitychange", sync);
    }
    media.addEventListener("change", setup);
    return () => {
      observer?.disconnect();
      media.removeEventListener("change", setup);
      el.ownerDocument.removeEventListener("visibilitychange", sync);
      animation.current?.cancel();
      animation.current = null;
    };
  }, [track, soft, manual]);
  useEffect(() => {
    if (time !== undefined && animation.current)
      animation.current.currentTime = Math.max(0, Math.min(time, track.duration + track.delay - 0.001));
  }, [track, time, soft]);
  const src = artwork(track.asset);
  return (
    <div className="ry-motion-anchor" style={{ left: track.left + "%", top: track.top + "%", width: track.size + "%" }}>
      <div className="ry-motion-asset" data-motion-id={track.id} ref={ref}>
        {src ? <img alt="" src={src} loading="lazy" draggable={false} /> : <span className="ry-motion-leaf" />}
      </div>
    </div>
  );
}

export function MotionLayer({ content, slot }: { content: InvitationContent; slot: MotionSlot }) {
  if (content.theme.master !== "essential") return null;
  const tracks = content.theme.motionTracks?.filter(t => t.slot === slot);
  if (!tracks?.length) return null;
  return <div className="ry-motion-layer" aria-hidden="true" data-motion-slot={slot}>
    {tracks.map(track => <MotionAsset key={track.id} track={track} soft={content.theme.motion === "soft"} />)}
  </div>;
}
