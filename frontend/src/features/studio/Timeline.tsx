import { bound, stamp, trackName, type Panel } from "./cinemaTools";
import type { Playhead } from "../invitation-runtime/studioClock";
import { useRef, useState, useLayoutEffect, type PointerEvent } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Diamond,
} from "lucide-react-upstream";
import { MAX_FRAMES, type MotionTrack } from "./motion";
import type { TrackStyle, SceneStyle } from "./cinema";

type Props = {
  tracks: MotionTrack[];
  styles: Record<string, TrackStyle>;
  active?: MotionTrack;
  frame: number;
  playhead: Playhead;
  scene: SceneStyle;
  openPanel: (p: Panel) => void;
  total: number;
  playing: boolean;
  seek: (ms: number) => void;
  toggle: () => void;
  pick: (t: MotionTrack, i?: number) => void;
  apply: (t: MotionTrack, patch: Partial<MotionTrack>) => void;
  addPoint: () => void;
};
export function Timeline({
  tracks,
  styles,
  active,
  frame,
  playhead,
  scene,
  openPanel,
  total,
  playing,
  seek,
  toggle,
  pick,
  apply,
  addPoint,
}: Props) {
  // Advance a single CSS variable and timer instead of reconciling every clip on each frame.
  const root = useRef<HTMLElement>(null);
  const scrub = useRef<HTMLInputElement>(null);
  const timer = useRef<HTMLSpanElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const paint = () => {
      const ms = Math.max(0, Math.min(total, playhead.read()));
      root.current!.style.setProperty("--cursor", (100 * ms) / total + "%");
      scrub.current!.value = String(Math.round(ms));
      timer.current!.textContent = stamp(ms);
    };
    paint();
    return playhead.subscribe(paint);
  }, [total, playhead]);
  useLayoutEffect(() => {
    const el = roll.current!,
      row = el.querySelector<HTMLElement>('[data-active="true"]');
    if (!row) return;
    const box = el.getBoundingClientRect(),
      r = row.getBoundingClientRect();
    if (r.bottom > box.bottom) el.scrollTop += r.bottom - box.bottom + 4;
    else if (r.top < box.top + 24) el.scrollTop += r.top - box.top - 25;
  }, [active?.id]);
  const effects: [Panel, string, number][] = [];
  if (
    scene.transition !== "none" ||
    scene.title !== "none" ||
    scene.photo !== "none"
  )
    effects.push(["scene", "Transisi", scene.duration]);
  if (scene.background !== "still") effects.push(["background", "Latar", 8000]);
  if (scene.camera) effects.push(["camera", "Kamera", total]);
  if (scene.particles !== "none")
    effects.push(["particles", "Partikel", total]);
  const [zoom, setZoom] = useState(1);
  const drag = useRef<{
    start: number;
    pointer: number;
    t: MotionTrack;
    mode: "move" | "end" | number;
    width: number;
    total: number;
  } | null>(null);
  useLayoutEffect(() => {
    if (drag.current && !tracks.some((t) => t.id === drag.current?.t.id))
      drag.current = null;
  }, [tracks]);
  function begin(
    e: PointerEvent<HTMLElement>,
    t: MotionTrack,
    mode: "move" | "end" | number,
  ) {
    e.stopPropagation();
    if (e.button !== 0 || drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const width = e.currentTarget
      .closest(".rc-lane")!
      .getBoundingClientRect().width;
    drag.current = {
      start: e.clientX,
      pointer: e.pointerId,
      t,
      mode,
      width,
      total,
    };
    pick(t, typeof mode === "number" ? mode : undefined);
  }
  function move(e: PointerEvent) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const delta = ((e.clientX - d.start) * d.total) / d.width;
    const { t, mode } = d;
    if (mode === "move") {
      const delay = bound(t.delay + delta, 0, 5000);
      apply(t, { delay });
      seek(delay);
    } else if (mode === "end") {
      const duration = bound(t.duration + delta, 300, 20000);
      apply(t, { duration });
      seek(t.delay + duration);
    } else if (mode > 0 && mode < t.frames.length - 1) {
      const at = bound(
        t.frames[mode].at + (delta * 100) / t.duration,
        t.frames[mode - 1].at + 1,
        t.frames[mode + 1].at - 1,
      );
      apply(t, {
        frames: t.frames.map((f, i) => (i === mode ? { ...f, at } : f)),
      });
      seek(t.delay + (at * t.duration) / 100);
    }
  }
  const scale = 100 / total;
  const ticks = Math.min(
    Math.floor(8 * zoom),
    Math.max(4, Math.floor(total / 1000)),
  );
  return (
    <section
      ref={root}
      className="rc-timeline"
      aria-label="Timeline multitrack"
    >
      <div className="rc-transport">
        <button aria-label="Kembali ke awal" onClick={() => seek(0)}>
          <RotateCcw />
        </button>
        <button
          className="rc-play"
          aria-label={playing ? "Jeda timeline" : "Putar timeline"}
          onClick={toggle}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <output>
          <span className="rc-time" ref={timer} />{" "}
          <span className="rc-total">/ {stamp(total)}</span>
        </output>
        <button
          title="Tambah keyframe"
          disabled={!active || active.frames.length >= MAX_FRAMES}
          onClick={addPoint}
        >
          <Diamond /> Keyframe
        </button>
        <div className="rc-spacer" />
        <button
          aria-label="Perkecil timeline"
          disabled={zoom <= 1}
          onClick={() => setZoom(zoom - 0.5)}
        >
          <ZoomOut />
        </button>
        <button
          aria-label="Perbesar timeline"
          disabled={zoom >= 3}
          onClick={() => setZoom(zoom + 0.5)}
        >
          <ZoomIn />
        </button>
      </div>
      <div
        ref={roll}
        className="rc-roll"
        onPointerMove={move}
        onLostPointerCapture={(e) => {
          if (drag.current?.pointer === e.pointerId) drag.current = null;
        }}
      >
        <div style={{ width: zoom * 100 + "%" }}>
          <div className="rc-row">
            <span>Waktu</span>
            <div className="rc-lane rc-ruler">
              {Array.from({ length: ticks + 1 }, (_, i) => (
                <span key={i} style={{ left: (i / ticks) * 100 + "%" }}>
                  {((i * total) / ticks / 1000).toFixed(1)}
                </span>
              ))}
              <input
                aria-label="Playhead bersama"
                min={0}
                max={total}
                step={1}
                type="range"
                ref={scrub}
                onInput={(e) => seek(e.currentTarget.valueAsNumber)}
              />
            </div>
          </div>
          {tracks.map((t, i) => (
            <div
              key={t.id}
              className="rc-row"
              data-active={t.id === active?.id}
            >
              <button
                className="rc-track-name"
                title={trackName(t, i, styles[t.id])}
                onClick={() => pick(t)}
              >
                {styles[t.id]?.hidden && (
                  <span aria-label="Tersembunyi">◌ </span>
                )}
                {trackName(t, i, styles[t.id])}
              </button>
              <div
                className="rc-lane"
                onPointerDown={(e) => {
                  pick(t);
                  const r = e.currentTarget.getBoundingClientRect();
                  seek(((e.clientX - r.left) * total) / r.width);
                }}
              >
                <div
                  className="rc-clip"
                  style={{
                    left: t.delay * scale + "%",
                    width: t.duration * scale + "%",
                    background: ["#438675", "#8369ac", "#966936", "#4677a5"][
                      i % 4
                    ],
                  }}
                  onPointerDown={(e) => begin(e, t, "move")}
                >
                  <span
                    className="rc-end"
                    title="Seret untuk mengatur durasi"
                    onPointerDown={(e) => begin(e, t, "end")}
                  />
                  {t.frames.map((f, j) => (
                    <button
                      key={j}
                      title={f.at + "%"}
                      aria-label={"Titik " + f.at + "% · " + (i + 1)}
                      aria-pressed={active?.id === t.id && frame === j}
                      style={{ left: f.at + "%" }}
                      onPointerDown={(e) => begin(e, t, j)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") pick(t, j);
                      }}
                    />
                  ))}
                </div>
                <i className="rc-cursor" />
              </div>
            </div>
          ))}
          {effects.map(([id, label, end]) => (
            <div key={id} className="rc-row rc-effect">
              <button
                className="rc-track-name"
                aria-label={"Atur " + label}
                onClick={() => openPanel(id)}
              >
                {label}
              </button>
              <div
                className="rc-lane"
                onPointerDown={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  seek(((e.clientX - r.left) * total) / r.width);
                }}
              >
                <span
                  className="rc-span"
                  style={{ width: end * scale + "%" }}
                />
                <i className="rc-cursor" />
              </div>
            </div>
          ))}
          {!tracks.length && !effects.length && (
            <p className="rc-hint">
              Tambahkan aset untuk menyusun gerakan pada timeline.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
