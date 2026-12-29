import { memo, useState, useLayoutEffect, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Download,
  Keyboard,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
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
import {
  checkpoint,
  markSaved,
  storageError,
  type Session,
} from "./cinemaRecovery";
import { exportPack } from "./pack";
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
const layerSpots = [
  [17, 20],
  [82, 78],
  [82, 20],
  [17, 78],
  [50, 12],
  [50, 88],
  [14, 49],
  [86, 49],
  [31, 33],
  [69, 67],
  [69, 33],
  [31, 67],
];
const devices = [
  [360, 680, Smartphone],
  [768, 1024, Tablet],
  [1200, 800, Monitor],
] as const;
type Props = {
  source: Manifest;
  series?: string;
  resume?: Session;
  sample: string;
  guest: string;
  close: () => void;
  accept: (m: FilmDesign, save: boolean) => void;
};
export default function CinematicStudio({
  source,
  series = "",
  resume,
  sample,
  guest,
  close,
  accept,
}: Props) {
  const [m, set] = useState(() => upgradeCinema(source));
  const [slot, setSlot] = useState<MotionSlot>(resume?.slot ?? "cover");
  const [panel, show] = useState<Panel>(resume?.panel ?? "assets");
  const [selected, select] = useState(resume?.selected ?? ""),
    [frame, setFrame] = useState(0);
  const [device, setDevice] = useState(0),
    [scale, fit] = useState(1);
  const [playing, play] = useState(false),
    [guestView, inspect] = useState(false);
  const [playhead] = useState(createPlayhead);
  const [restart, replay] = useState(0);
  const [busy, wait] = useState(false);
  const [message, notify] = useState(resume ? "Sesi terakhir dipulihkan." : "");
  const [expanded, expand] = useState(false);
  const [help, tips] = useState(false);
  const [stored, record] = useState(resume ? "Sesi dipulihkan" : "");
  const [saved, snapshot] = useState<FilmDesign | null>(null);
  const touched = useRef(!!resume);
  const pending = useRef<Session | null>(null);
  const nextSlot = useRef<MotionSlot | null>(null);
  const dragging = useRef(false);
  const helpBox = useRef<HTMLDialogElement>(null);
  const commit = () => {
    const entry = pending.current;
    if (!entry) return true;
    try {
      checkpoint(entry);
      pending.current = null;
      record("Sesi tersimpan");
      return true;
    } catch {
      record("Sesi belum tersimpan");
      notify("Penyimpanan penuh atau diblokir. Ekspor ZIP untuk menyimpan.");
      return false;
    }
  };
  useLayoutEffect(() => {
    if (!touched.current || m === saved) {
      pending.current = null;
      return;
    }
    pending.current = { m, series, slot, panel, selected };
    const timer = setTimeout(commit, 400);
    return () => clearTimeout(timer);
  }, [m, series, slot, panel, selected, saved]);
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) commit();
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (!commit()) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("pagehide", commit);
    window.addEventListener("beforeunload", onLeave);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", commit);
      window.removeEventListener("beforeunload", onLeave);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
  const [focusKey, focus] = useState(0);
  type Snapshot = {
    design: FilmDesign;
    slot: MotionSlot;
    panel: Panel;
    selected: string;
    frame: number;
    time: number;
  };
  const history = useRef<Snapshot[]>([]),
    future = useRef<Snapshot[]>([]);
  function capture(): Snapshot {
    return {
      design: m,
      slot,
      panel,
      selected: t?.id ?? "",
      frame,
      time: playhead.read(),
    };
  }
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
    const id = setTimeout(() => notify(""), message.length > 58 ? 4500 : 2000);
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
    touched.current = true;
    notify("");
    record("Menyimpan…");
    const now = performance.now();
    play(false);
    if (
      !key ||
      lastEdit.current.key !== key ||
      (!dragging.current && now - lastEdit.current.at > 350) ||
      !history.current.length
    )
      history.current = [...history.current.slice(-59), capture()];
    lastEdit.current = { at: now, key };
    future.current = [];
    set(next);
  }
  function restore(back: boolean) {
    const stack = back ? history : future,
      other = back ? future : history;
    const item = stack.current.pop();
    if (!item) return;
    // A copy can create a new layer in a different section. Redo must return to its destination.
    const added = m.motionTracks.find(
      (a) => !item.design.motionTracks.some((v) => v.id === a.id),
    );
    const target = added?.slot ?? item.slot;
    other.current.push({
      ...capture(),
      slot: target,
      panel: item.panel,
      selected: added?.id ?? (slot === target ? (t?.id ?? "") : item.selected),
    });
    lastEdit.current = { at: 0, key: "" };
    set(item.design);
    setSlot(item.slot);
    show(item.panel);
    select(item.selected);
    setFrame(item.frame);
    nextSlot.current = null;
    seek(item.time);
    touched.current = item.design !== saved;
    if (item.design === saved) {
      markSaved(item.design, series);
      record("Draf tersimpan");
    } else record("Menyimpan…");
    notify(slot !== item.slot ? "Kembali ke " + motionSlots[item.slot] : "");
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
    if (i === undefined && guestView) editView();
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
  function add(a?: MotionTrack, destination: MotionSlot = slot, asset = "") {
    if (m.motionTracks.length >= MAX_TRACKS) return;
    const id = crypto.randomUUID();
    const used = m.motionTracks.filter((v) => v.slot === destination);
    const spots = layerSpots;
    const [left, top] =
      spots.find(([x, y]) =>
        used.every((layer) => Math.hypot(layer.left - x, layer.top - y) > 12),
      ) ?? spots[used.length];
    const across = slot !== destination;
    const dx = a ? bound(a.left + (a.left >= 86 ? -9 : 9), 0, 100) : left;
    const dy = a ? bound(a.top + (a.top >= 86 ? -9 : 9), 0, 100) : top;
    const overlaps = used.some(
      (row) => Math.hypot(row.left - dx, row.top - dy) < 7,
    );
    const next: MotionTrack = a
      ? {
          ...structuredClone(a),
          id,
          slot: destination,
          left: across ? a.left : overlaps ? left : dx,
          top: across ? a.top : overlaps ? top : dy,
        }
      : {
          id,
          slot,
          asset,
          left,
          top,
          size: 16,
          delay: 0,
          duration: 4000,
          repeat: "loop",
          easing: "ease-in-out",
          frames: structuredClone(presets.float),
        };
    const style = {
      ...(a ? (m.cinema.tracks[a.id] ?? normalTrack) : normalTrack),
    };
    if (destination === "cover") {
      style.depth = 0;
      style.basedOn = "time";
      style.link = "";
    }
    if (style.link === destination) style.link = "";
    if (a && !across && style.label) {
      const base = style.label.replace(/ salinan( [0-9]+)?$/, "").slice(0, 29);
      let i = 1;
      do {
        style.label = base + " salinan" + (i > 1 ? " " + i : "");
        i++;
      } while (
        used.some((row) => m.cinema.tracks[row.id]?.label === style.label)
      );
    }
    change({
      motionTracks: [...m.motionTracks, next],
      cinema: {
        ...m.cinema,
        tracks: { ...m.cinema.tracks, [id]: { ...style } },
      },
    });
    if (across) {
      setSlot(destination);
      notify("Layer disalin ke " + motionSlots[destination]);
    }
    pick(next);
    show("assets");
    seek(next.delay + Math.min(next.duration, 1500));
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
  function go(next: MotionSlot, scroll = false) {
    notify("");
    nextSlot.current = scroll ? next : null;
    lastEdit.current = { at: 0, key: "" };
    setSlot(next);
    setFrame(0);
    select("");
    seek(1500);
  }
  function finish(save: boolean) {
    if (busy) return;
    try {
      validate(m);
      if (save) {
        lastEdit.current = { at: 0, key: "" };
        accept(m, true);
        pending.current = null;
        touched.current = false;
        markSaved(m, series);
        snapshot(m);
        record("Draf tersimpan");
        notify("Draf tersimpan.");
      } else {
        if (
          !commit() &&
          !window.confirm("Sesi tidak dapat disimpan. Kembali tanpa cadangan?")
        )
          return;
        accept(m, false);
        close();
      }
    } catch (err) {
      notify(storageError(err));
    }
  }
  async function download() {
    if (busy) return;
    wait(true);
    play(false);
    try {
      const blob = await exportPack(m);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = m.name.trim().replaceAll(" ", "-") + ".zip";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      notify("ZIP siap dipindahkan ke Template Studio.");
    } catch (error) {
      notify(storageError(error));
    } finally {
      wait(false);
    }
  }
  function toggle() {
    if (playing) play(false);
    else if (playhead.read() >= total) run();
    else {
      editView();
      play(true);
    }
  }
  function hotkey(e: KeyboardEvent) {
    if (
      busy ||
      help ||
      guestView ||
      e.defaultPrevented ||
      e.isComposing ||
      e.altKey
    )
      return;
    const el = e.target as HTMLElement;
    const key = e.key.toLowerCase(),
      ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && key === "s") {
      e.preventDefault();
      if (el.matches?.('input[type="number"]')) {
        el.blur();
        requestAnimationFrame(() =>
          dialog.current
            ?.querySelector<HTMLButtonElement>(".rc-head .rc-primary")
            ?.click(),
        );
      } else finish(true);
      return;
    }
    if (
      el.isContentEditable ||
      el.matches?.("textarea,select,input:not([type=range])")
    )
      return;
    if (ctrl && key === "z") restore(!e.shiftKey);
    else if (ctrl && key === "y") restore(false);
    else if (ctrl && key === "d" && t) add(t);
    else if (ctrl) return;
    else if (key === " " && !el.matches?.("button,input")) toggle();
    else if (key === "?" || key === "f1") tips(true);
    else if (t && !el.matches?.("input") && key === "delete" && !e.repeat)
      remove(t);
    else if (
      t &&
      !el.matches?.("input") &&
      ["arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)
    ) {
      const d = e.shiftKey ? 5 : 1;
      const left = bound(
        t.left + (key === "arrowleft" ? -d : key === "arrowright" ? d : 0),
        0,
        100,
      );
      const top = bound(
        t.top + (key === "arrowup" ? -d : key === "arrowdown" ? d : 0),
        0,
        100,
      );
      if (left !== t.left || top !== t.top) patch(t, { left, top });
    } else return;
    e.preventDefault();
  }
  const keys = useRef(hotkey);
  useLayoutEffect(() => {
    keys.current = hotkey;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useLayoutEffect(() => {
    const el = helpBox.current;
    if (help && !el?.open) el?.showModal();
    if (!help && el?.open) el.close();
  }, [help]);
  const activeSlots = Object.entries(motionSlots).filter(
    ([k]) => m.master !== "essential" || !["gift", "story"].includes(k),
  );
  const handlers = useRef({
    blocked: () => {},
    scroll: (_slot: MotionSlot) => {},
  });
  useLayoutEffect(() => {
    handlers.current = {
      blocked: () =>
        notify("Gunakan Mode tamu untuk mencoba tombol dan formulir."),
      scroll: (next) => {
        if (!busy && next !== slot && activeSlots.some(([k]) => k === next))
          go(next, true);
      },
    };
  });
  const [previewEvents] = useState(() => ({
    onShortcut: (e: KeyboardEvent) => keys.current(e),
    onSlotScroll: (next: MotionSlot) => handlers.current.scroll(next),
    onBlocked: () => handlers.current.blocked(),
  }));
  const slotIndex = activeSlots.findIndex(([id]) => id === slot);
  const clock = {
    slot,
    playhead: guestView ? undefined : playhead,
    length: total,
    selected: t?.id ?? "",
    select: (id: string) => {
      play(false);
      if (t?.id !== id) setFrame(0);
      select(id);
      if (!["assets", "motion", "depth", "light", "actions"].includes(panel))
        show("assets");
    },
    resize: (id: string, size: number) => {
      const a = m.motionTracks.find((v) => v.id === id);
      if (a && size !== a.size) patch(a, { size });
    },
    move: (id: string, left: number, top: number) => {
      const a = m.motionTracks.find((l) => l.id === id);
      if (a && (a.left !== left || a.top !== top)) patch(a, { left, top });
    },
  };
  return createPortal(
    <dialog
      onPointerDownCapture={(e) => {
        lastEdit.current = { at: 0, key: "" };
        dragging.current = !!(e.target as HTMLElement).closest(
          ".rc-clip,input[type=range]",
        );
      }}
      onPointerUpCapture={() => (dragging.current = false)}
      onPointerCancelCapture={() => (dragging.current = false)}
      ref={dialog}
      className="rc-studio"
      aria-label="Cinematic Studio"
      onCancel={(e) => {
        e.preventDefault();
        if (help) tips(false);
        else if (expanded) expand(false);
        else if (guestView) editView();
        else if (!busy) finish(false);
      }}
    >
      <fieldset
        disabled={busy}
        className="rc-shell"
        data-expanded={expanded}
        data-inspect={guestView}
      >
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
          <span
            className="rc-save-state"
            data-full={stored === "Sesi belum tersimpan"}
          >
            {stored}
          </span>
          <button
            title="Pintasan keyboard"
            aria-label="Pintasan keyboard"
            className="rc-help-trigger"
            onClick={() => tips(true)}
          >
            <Keyboard />
          </button>
          <button title="Ekspor ZIP" aria-label="Ekspor ZIP" onClick={download}>
            <Download />
          </button>
          <button
            title="Urungkan · Ctrl+Z"
            aria-label="Urungkan perubahan"
            disabled={!history.current.length}
            onClick={() => restore(true)}
          >
            <Undo2 />
          </button>
          <button
            title="Ulangi · Ctrl+Shift+Z"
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
          <button
            className="rc-primary"
            aria-label="Simpan draf"
            title="Simpan tanpa keluar · Ctrl+S"
            onClick={() => finish(true)}
          >
            <Save />
            <span>Simpan draf</span>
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
            <div className="rc-step">
              <button
                aria-label="Bagian sebelumnya"
                disabled={slotIndex <= 0}
                onClick={() => go(activeSlots[slotIndex - 1][0] as MotionSlot)}
              >
                <ChevronLeft />
              </button>
              <span>{motionSlots[slot]}</span>
              <button
                aria-label="Bagian selanjutnya"
                disabled={slotIndex >= activeSlots.length - 1}
                onClick={() => go(activeSlots[slotIndex + 1][0] as MotionSlot)}
              >
                <ChevronRight />
              </button>
            </div>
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
            <button
              aria-label={expanded ? "Kembalikan panel" : "Perbesar kanvas"}
              title={expanded ? "Kembalikan panel" : "Perbesar kanvas"}
              onClick={() => expand(!expanded)}
            >
              {expanded ? <Minimize2 /> : <Maximize2 />}
              <span>{Math.max(0, Math.round(scale * 100))}%</span>
            </button>
          </div>
          <div className="rc-canvas" ref={canvas} data-busy={busy}>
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
                  editor={!guestView}
                  skipJump={nextSlot}
                  {...previewEvents}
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
          {!guestView && (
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
              toggle={toggle}
            />
          )}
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
                slots={activeSlots}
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
            {busy ? "Memproses berkas…" : message}
          </div>
        )}
      </fieldset>
      <dialog
        className="rc-help"
        ref={helpBox}
        aria-label="Pintasan keyboard"
        onCancel={(e) => {
          e.preventDefault();
          e.stopPropagation();
          tips(false);
        }}
      >
        <h2>Pintasan keyboard</h2>
        {[
          ["Simpan tanpa keluar", "Ctrl + S"],
          ["Urungkan", "Ctrl + Z"],
          ["Ulangi", "Ctrl + Shift + Z"],
          ["Duplikasi layer", "Ctrl + D"],
          ["Geser 1%", "← ↑ ↓ →"],
          ["Geser 5%", "Shift + panah"],
          ["Hapus layer", "Delete"],
          ["Putar atau jeda", "Spasi"],
        ].map(([name, key]) => (
          <p key={name}>
            {name} <kbd>{key}</kbd>
          </p>
        ))}
        <small>
          Di Mac gunakan ⌘ sebagai pengganti Ctrl. Saat mengetik, pintasan teks
          tetap bekerja.
        </small>
        <button onClick={() => tips(false)}>Tutup</button>
      </dialog>
    </dialog>,
    document.body,
  );
}
