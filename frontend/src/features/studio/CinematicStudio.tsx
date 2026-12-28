import { memo, useState, useLayoutEffect, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Film,
  Smartphone,
  Tablet,
  Monitor,
  Save,
  Eye,
  Undo2,
  Redo2,
  Check,
  Layers,
} from "lucide-react-upstream";
import { Preview } from "./Preview";
import { CinemaPanels } from "./CinemaPanels";
import {
  bound,
  createPlayhead,
  panels,
  panelTitles,
  type Panel,
} from "./cinemaTools";
import { Timeline } from "./Timeline";
import {
  checkBudget,
  defaultScene,
  normalTrack,
  upgradeCinema,
  type FilmDesign,
  type SceneStyle,
} from "./cinema";
import {
  MAX_TRACKS,
  MAX_FRAMES,
  motionSlots,
  presets,
  type MotionSlot,
  type MotionTrack,
} from "./motion";
import { artwork, validate, type Manifest } from "./manifest";
import { StudioClock } from "../invitation-runtime/studioClock";
import { TIER_LABEL } from "../packages/tiers";
import "./cinematic-studio.css";

const Screen = memo(Preview);
const devices = [
  [360, 680, Smartphone],
  [768, 1024, Tablet],
  [1200, 800, Monitor],
] as const;
type Props = {
  source: Manifest;
  sample: string;
  guest: string;
  close: () => void;
  accept: (m: FilmDesign, save: boolean) => void;
};
export default function CinematicStudio({
  source,
  sample,
  guest,
  close,
  accept,
}: Props) {
  const [m, set] = useState(() => upgradeCinema(source));
  const [slot, setSlot] = useState<MotionSlot>("cover");
  const [panel, show] = useState<Panel>("assets");
  const [selected, select] = useState(""),
    [frame, setFrame] = useState(0);
  const [device, setDevice] = useState(0),
    [scale, fit] = useState(1);
  const [playing, play] = useState(false),
    [guestView, inspect] = useState(false);
  const [playhead] = useState(createPlayhead);
  const [restart, replay] = useState(0);
  const [busy, wait] = useState(false);
  const [message, notify] = useState("");
  const [focusKey, focus] = useState(0);
  const history = useRef<FilmDesign[]>([]),
    future = useRef<FilmDesign[]>([]);
  const lastEdit = useRef({ at: 0, key: "" });

  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLDivElement>(null);
  const [width, height] = devices[device];
  const tracks = m.motionTracks.filter((t) => t.slot === slot);
  const t = tracks.find((t) => t.id === selected) ?? tracks[0];
  const scene = m.cinema.sections[slot] ?? defaultScene;
  const total = Math.max(
    8000,
    ...tracks.map((a) => a.duration + a.delay),
    scene.duration,
  );

  useLayoutEffect(() => {
    if (playhead.read() > total) playhead.set(total);
  }, [total, playhead]);
  const budget = checkBudget(m);
  const bytes = Array.from(budget.sources).reduce(
    (n, id) => n + (artwork(id)?.length ?? 0) * 0.75,
    0,
  );
  const budgetLabel =
    budget.sources.size > 14 || bytes > 2000000
      ? "Kurangi gambar agar ZIP dapat diekspor."
      : budget.warn
        ? "Uji kelancaran di HP sebelum terbit."
        : "";
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, []);
  useLayoutEffect(() => {
    const el = canvas.current!;
    const observer = new ResizeObserver(([entry]) =>
      fit(
        Math.min(
          1,
          (entry.contentRect.width - 24) / width,
          (entry.contentRect.height - 24) / height,
        ),
      ),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [height, width]);
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => notify(""), 4600);
    return () => clearTimeout(id);
  }, [message]);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now() - playhead.read();
    let raf = 0;
    function tick(now: number) {
      const ms = Math.max(0, now - start);
      playhead.set(Math.min(ms, total));
      if (ms >= total) play(false);
      else raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total, playhead, restart]);
  function editView() {
    if (guestView) {
      inspect(false);
      focus((n) => n + 1);
    }
  }
  function seek(ms: number) {
    play(false);
    editView();
    playhead.set(Math.max(0, ms));
  }
  function run() {
    editView();
    playhead.set(0);
    replay((n) => n + 1);
    play(true);
  }
  function change(p: Partial<FilmDesign>, key = "") {
    const next = { ...m, ...p };
    try {
      validate(next);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Pengaturan tidak valid.");
      return;
    }
    const now = performance.now();
    play(false);
    if (
      !key ||
      lastEdit.current.key !== key ||
      now - lastEdit.current.at > 280 ||
      !history.current.length
    )
      history.current = [...history.current.slice(-59), m];
    lastEdit.current = { at: now, key };
    future.current = [];
    set(next);
  }
  function restore(back: boolean) {
    const stack = back ? history : future,
      other = back ? future : history;
    const item = stack.current.pop();
    if (!item) return;
    other.current.push(m);
    lastEdit.current = { at: 0, key: "" };
    set(item);
    setFrame(0);
    play(false);
  }
  function editScene(p: Partial<SceneStyle>) {
    change(
      {
        cinema: {
          ...m.cinema,
          sections: { ...m.cinema.sections, [slot]: { ...scene, ...p } },
        },
      },
      slot + ":" + Object.keys(p).join(),
    );
  }
  function pick(a: MotionTrack, i?: number) {
    select(a.id);
    setFrame(i ?? 0);
    if (i !== undefined) {
      show("motion");
      seek(a.delay + (a.duration * a.frames[i].at) / 100);
    }
  }
  function patch(a: MotionTrack, p: Partial<MotionTrack>) {
    change(
      {
        motionTracks: m.motionTracks.map((v) =>
          v.id === a.id ? { ...v, ...p } : v,
        ),
      },
      a.id + ":" + Object.keys(p).join() + ":" + frame,
    );
  }
  function add(a?: MotionTrack) {
    if (m.motionTracks.length >= MAX_TRACKS) return;
    const id = crypto.randomUUID();
    const next: MotionTrack = a
      ? {
          ...structuredClone(a),
          id,
          left: bound(a.left + 7, 0, 100),
          top: bound(a.top + 6, 0, 100),
        }
      : {
          id,
          slot,
          asset: "",
          left: tracks.length % 2 === 0 ? 17 : 82,
          top: tracks.length % 2 === 0 ? 20 : 78,
          size: 16,
          delay: 0,
          duration: 4000,
          repeat: "loop",
          easing: "ease-in-out",
          frames: structuredClone(presets.float),
        };
    const style = a ? (m.cinema.tracks[a.id] ?? normalTrack) : normalTrack;
    change({
      motionTracks: [...m.motionTracks, next],
      cinema: {
        ...m.cinema,
        tracks: { ...m.cinema.tracks, [id]: { ...style } },
      },
    });
    pick(next);
    seek(1500);
  }
  function remove(a: MotionTrack) {
    const map = { ...m.cinema.tracks };
    delete map[a.id];
    change({
      motionTracks: m.motionTracks.filter((v) => v.id !== a.id),
      cinema: { ...m.cinema, tracks: map },
    });
    select("");
    setFrame(0);
  }
  function addPoint() {
    if (!t || t.frames.length >= MAX_FRAMES) return;
    const pos = playhead.read();
    let at = bound(((pos - t.delay) / t.duration) * 100, 1, 99);
    if (
      pos <= t.delay ||
      pos >= t.delay + t.duration ||
      t.frames.some((f) => f.at === at)
    ) {
      const ranges = t.frames.slice(1).map((f, i) => [t.frames[i].at, f.at]);
      const [left, right] = ranges.sort(
        (a, b) => b[1] - b[0] - (a[1] - a[0]),
      )[0];
      at = Math.round((left + right) / 2);
    }
    const j = t.frames.findIndex((f) => f.at > at),
      a = t.frames[j - 1],
      b = t.frames[j];
    const f = { ...a, at };
    for (const k of ["x", "y", "rotate", "scale", "opacity"] as const)
      f[k] = Math.round(a[k] + ((b[k] - a[k]) * (at - a.at)) / (b.at - a.at));
    const frames = t.frames.toSpliced(j, 0, f);
    patch(t, { frames });
    pick({ ...t, frames }, j);
  }
  function go(next: MotionSlot) {
    setSlot(next);
    setFrame(0);
    select("");
    seek(1500);
    focus((n) => n + 1);
  }
  function finish(save: boolean) {
    try {
      validate(m);
      accept(m, save);
      close();
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : "Periksa ruang penyimpanan browser.",
      );
    }
  }
  const activeSlots = Object.entries(motionSlots).filter(
    ([k]) => m.master !== "essential" || !["gift", "story"].includes(k),
  );
  const clock = {
    slot,
    playhead: guestView ? undefined : playhead,
    length: total,
    selected: t?.id ?? "",
    select: (id: string) => {
      select(id);
      show("assets");
    },
    move: (id: string, left: number, top: number) => {
      const a = m.motionTracks.find((l) => l.id === id);
      if (a && (a.left !== left || a.top !== top)) patch(a, { left, top });
    },
  };
  return createPortal(
    <dialog
      ref={dialog}
      className="rc-studio"
      aria-label="Cinematic Studio"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) finish(false);
      }}
    >
      <fieldset disabled={busy} className="rc-shell">
        <header className="rc-head">
          <button
            aria-label="Kembali ke Template Studio"
            onClick={() => finish(false)}
          >
            <ArrowLeft />
          </button>
          <span className="rc-brand">
            <Film /> Cinematic Studio
          </span>
          <span className="rc-name">
            {m.name} <small>· {TIER_LABEL[m.master]}</small>
          </span>
          <div className="rc-spacer" />
          <button
            aria-label="Urungkan perubahan"
            disabled={!history.current.length}
            onClick={() => restore(true)}
          >
            <Undo2 />
          </button>
          <button
            aria-label="Ulangi perubahan"
            disabled={!future.current.length}
            onClick={() => restore(false)}
          >
            <Redo2 />
          </button>
          <button
            className="rc-guest"
            aria-pressed={guestView}
            onClick={() => {
              play(false);
              inspect(!guestView);
              focus((n) => n + 1);
            }}
          >
            <Eye />
            {guestView ? "Edit" : "Mode tamu"}
          </button>
          <button className="rc-primary" onClick={() => finish(true)}>
            <Save />
            Simpan draf
          </button>
        </header>
        <div className="rc-left">
          <div className="rc-scenes">
            <label>
              Bagian undangan
              <select
                aria-label="Bagian undangan"
                value={slot}
                onChange={(e) => go(e.target.value as MotionSlot)}
              >
                {activeSlots.map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <nav aria-label="Alat sinematik">
            {(Object.keys(panels) as Panel[]).map((key) => {
              const [name, Icon] = panels[key];
              return (
                <button
                  key={key}
                  aria-pressed={panel === key}
                  onClick={() => {
                    show(key);
                    if (guestView) go(slot);
                  }}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <div className="rc-budget">
            <strong>
              <Layers /> {budget.count} / {MAX_TRACKS} layer
            </strong>
            <small>
              {budget.particles} partikel · {Math.round(bytes / 1024)} KB aset
              unggahan
            </small>
            {budgetLabel && <p>{budgetLabel}</p>}
          </div>
        </div>
        <div className="rc-main">
          <div className="rc-toolbar">
            <span>{motionSlots[slot]}</span>
            <div>
              {devices.map(([w, , Icon], i) => (
                <button
                  key={w}
                  aria-label={w + " px"}
                  aria-pressed={device === i}
                  onClick={() => setDevice(i)}
                >
                  <Icon />
                  {w}
                </button>
              ))}
            </div>
            <span>{Math.max(0, Math.round(scale * 100))}%</span>
          </div>
          <div className="rc-canvas" ref={canvas}>
            <div
              className="rc-sheet"
              style={{
                width,
                height,
                transform:
                  "translate(-50%,-50%) scale(" + Math.max(0.1, scale) + ")",
              }}
            >
              <StudioClock.Provider value={clock}>
                <Screen
                  key={focusKey}
                  width={width}
                  height={height}
                  cover={slot === "cover"}
                  sample={sample}
                  guest={guest}
                  slot="cover"
                  focus={slot}
                  design={m}
                />
              </StudioClock.Provider>
            </div>
            {guestView && (
              <span className="rc-live">
                Mode tamu · coba gulir atau tekan tombol
              </span>
            )}
          </div>
          <Timeline
            tracks={tracks}
            styles={m.cinema.tracks}
            active={t}
            frame={frame}
            scene={scene}
            openPanel={show}
            playhead={playhead}
            total={total}
            playing={playing}
            seek={seek}
            pick={pick}
            apply={patch}
            addPoint={addPoint}
            toggle={() =>
              playing
                ? play(false)
                : playhead.read() >= total
                  ? run()
                  : (editView(), play(true))
            }
          />
        </div>
        <aside className="rc-right">
          <div className="rc-inspector" key={panel + slot}>
            <h2>{panelTitles[panel]}</h2>
            {m.motion === "soft" && panel !== "style" && (
              <small>
                Gerak minimum aktif. Ubah di Gaya untuk memutar animasi.
              </small>
            )}
            {guestView ? (
              <button onClick={() => go(slot)}>Kembali mengedit</button>
            ) : (
              <CinemaPanels
                design={m}
                slot={slot}
                scene={scene}
                panel={panel}
                track={t}
                tracks={tracks}
                frame={frame}
                change={change}
                editScene={editScene}
                patch={patch}
                pick={pick}
                add={add}
                remove={remove}
                run={run}
                notify={notify}
                setBusy={wait}
                seek={seek}
              />
            )}
          </div>
          <div className="rc-bottom">
            <button onClick={() => finish(false)}>
              <Check />
              Terapkan & kembali
            </button>
          </div>
        </aside>
        {(message || busy) && (
          <div className="rc-alert" role="status">
            {busy ? "Mengolah gambar…" : message}
          </div>
        )}
      </fieldset>
    </dialog>,
    document.body,
  );
}
