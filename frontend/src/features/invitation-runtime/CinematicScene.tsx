import { Clock, Mail, Flower2 } from "lucide-react-upstream";
import { StudioClock } from "./studioClock";
import { openFilmPopup } from "./filmPopupState";
import { useContext, useLayoutEffect, useRef, type ReactNode } from "react";
import type { InvitationContent } from "@/types";
import { artwork } from "../studio/manifest";
import { masterArt, ornamentArt } from "../studio/signature";
import { emptyLayer } from "../studio/models";
import { defaultScene, normalTrack, deepZoom, type SceneStyle } from "../studio/cinema";
import {
  keyframes,
  timing,
  type MotionSlot,
  type MotionTrack,
} from "../studio/motion";
import { destinations, visibleSections } from "./sections";
import "./cinematic-scene.css";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
type Content = InvitationContent;
const easeKeys: Record<SceneStyle["transition"], Keyframe> = {
  none: {},
  fade: { opacity: 0 },
  stack: { transform: "translateY(38%) scale(.92)", opacity: 0.65 },
  left: { transform: "translateX(55%)" },
  right: { transform: "translateX(-55%)" },
  up: { transform: "translateY(35%)" },
  down: { transform: "translateY(-35%)" },
  zoomIn: { transform: "scale(.72)", opacity: 0.25 },
  zoomOut: { transform: "scale(1.45)", opacity: 0.25 },
  zoomDeep: { transform: "scale(1)" },
  curtain: { clipPath: "inset(0 50%)" },
};
const introKeys = {
  rise: { transform: "translateY(22px)", opacity: 0 },
  scale: { transform: "scale(.86)", opacity: 0 },
  dissolve: { opacity: 0 },
  none: {},
};

function Ornament({
  track: t,
  content: c,
}: {
  track: MotionTrack;
  content: Content;
}) {
  const ctl = useContext(StudioClock);
  const style = c.theme.cinema!.tracks[t.id] ?? normalTrack;
  const src =
    style.source === "photo"
      ? c.cover.image || artwork(c.theme.asset) || masterArt(c.theme)
    : (style.source === "art" && artwork(t.asset)) || ornamentArt(c.theme, t.id, style.source);
  const ObjectIcon = style.source === "clock" ? Clock : style.source === "letter" ? Mail : style.source === "flower" ? Flower2 : null;
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
    size: number;
    resize: boolean;
    pointer: number;
    width: number;
    height: number;
  } | null>(null);
  const edit = ctl?.slot === t.slot && ctl.playhead !== undefined;
  const link =
    style.link && visibleSections(c).includes(style.link) ? style.link : null;
  if (style.hidden) return null;
  return (
    <div
      className="cs-anchor"
      data-track={t.id}
      data-source={style.source}
      data-depth={style.depth}
      style={{ left: t.left + "%", top: t.top + "%", width: t.size + "%" }}
      data-edit={edit ? "yes" : undefined}
      data-selected={edit && ctl?.selected === t.id ? "yes" : undefined}
      onPointerDown={
        edit
          ? (e) => {
              if (e.button !== 0 || drag.current) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              const box =
                e.currentTarget.parentElement!.getBoundingClientRect();
              drag.current = {
                size: t.size,
                pointer: e.pointerId,
                width: box.width,
                height: box.height,
                resize: (e.target as HTMLElement).classList.contains(
                  "cs-handle",
                ),
                x: e.clientX,
                y: e.clientY,
                left: t.left,
                top: t.top,
              };
              ctl.select(t.id);
            }
          : undefined
      }
      onPointerMove={
        edit
          ? (e) => {
              const d = drag.current;
              if (!d || d.pointer !== e.pointerId) return;
              if (d.resize) {
                e.currentTarget.style.width =
                  Math.min(
                    50,
                    Math.max(
                      4,
                      Math.round(d.size + ((e.clientX - d.x) * 200) / d.width),
                    ),
                  ) + "%";
                return;
              }
              const box = d;
              const x = Math.round(
                100 * clamp(d.left / 100 + (e.clientX - d.x) / box.width),
              );
              const y = Math.round(
                100 * clamp(d.top / 100 + (e.clientY - d.y) / box.height),
              );
              e.currentTarget.style.left = x + "%";
              e.currentTarget.style.top = y + "%";
            }
          : undefined
      }
      onPointerUp={
        edit
          ? (e) => {
              if (!drag.current || drag.current.pointer !== e.pointerId) return;
              const resize = drag.current.resize;
              drag.current = null;
              if (resize) {
                ctl.resize(
                  t.id,
                  Math.round(parseFloat(e.currentTarget.style.width)),
                );
                return;
              }
              ctl.move(
                t.id,
                Math.round(parseFloat(e.currentTarget.style.left)),
                Math.round(parseFloat(e.currentTarget.style.top)),
              );
            }
          : undefined
      }
      onLostPointerCapture={(e) => {
        if (!drag.current || drag.current.pointer !== e.pointerId) return;
        e.currentTarget.style.width = t.size + "%";
        drag.current = null;
        e.currentTarget.style.left = t.left + "%";
        e.currentTarget.style.top = t.top + "%";
      }}
    >
      {edit && ctl.selected === t.id && (
        <span
          className="cs-handle"
          title="Seret ke samping untuk mengatur ukuran"
        />
      )}
      <div data-motion-id={t.id} className="cs-motion">
        <div
          style={{ transform: "rotate(" + style.rotation + "deg)" }}
          data-mask={style.mask}
        >
          {ObjectIcon && !src ? (
            <span className="cs-object" aria-hidden="true"><ObjectIcon strokeWidth={1.4} /></span>
          ) : src ? (
            <img alt="" src={src} draggable={false} loading="lazy" />
          ) : (
            <span className="ry-motion-leaf" />
          )}
        </div>
        {link && !edit && (
          <button
            type="button"
            aria-label={style.label.trim() || "Lihat " + destinations[link]}
            className="cs-hotspot"
            aria-haspopup={c.theme.master === "beyond" && c.theme.scene === "aurora-film" ? "dialog" : undefined}
            onClick={(e) => {
              const root = e.currentTarget.closest(
                '[data-testid="invitation-runtime"]',
              );
              const popup = root?.querySelector<HTMLDialogElement>(
                '[data-film-popup="' + link + '"]',
              );
              if (popup) {
                openFilmPopup(popup, e.currentTarget);
                return;
              }
              const target =
                root?.querySelector<HTMLElement>(
                  '[data-cine-stop="' + link + '"]',
                ) ??
                root?.querySelector<HTMLElement>(
                  '[data-testid="inv-section-' + link + '"]',
                );
              target?.scrollIntoView({ block: "start", behavior: "instant" });
              target?.focus({ preventScroll: true });
            }}
          >
            {c.theme.edition && (ObjectIcon || ["letter","flower","clock"].includes(t.id)) ? (
              <span aria-hidden="true" className="signature-caption">
                {link === "schedule" ? "Jadwal" : link === "rsvp" ? "RSVP" : link === "guestbook" ? "Ucapan" : destinations[link]}
              </span>
            ) : <span aria-hidden="true">↗</span>}
          </button>
        )}
      </div>
    </div>
  );
}

function scenery(c: Content, slot: MotionSlot, film: boolean) {
  const theme = c.theme;
  const inside = slot === "header" ? theme.layers?.header : undefined;
  if (slot === "cover" || slot === "header")
    return {
      url:
        artwork(inside?.asset) ||
        (film && slot === "header"
          ? null
          : c.cover.image || artwork(theme.asset) || masterArt(theme)),
      props: inside ?? {
        ...emptyLayer,
        zoom: theme.zoom ?? 100,
        focus: theme.focus ?? 50,
        blur: theme.blur ?? 0,
        glare: theme.glare ?? 0,
      },
    };
  const custom = c.backgrounds?.[slot];
  const photo =
    custom?.source === "cover"
      ? c.cover.image || artwork(theme.asset)
      : custom && c.gallery[custom.source];
  const layer = theme.layers?.[slot];
  return {
    url:
      photo ||
      artwork(layer?.asset) ||
      (layer && !film ? masterArt(theme) : null),
    props: photo && custom ? custom : (layer ?? emptyLayer),
  };
}

export function CinematicScene({
  content: c,
  slot,
  children,
  film = false,
  reading = false,
}: {
  content: Content;
  slot: MotionSlot;
  children: ReactNode;
  film?: boolean;
  reading?: boolean;
}) {
  const ctl = useContext(StudioClock);
  const root = useRef<HTMLDivElement>(null);
  const cinema = c.theme.cinema!;
  const s = cinema.sections[slot] ?? defaultScene;
  const tracks = c.theme.motionTracks?.filter((t) => t.slot === slot) ?? [];
  const { url, props } = scenery(c, slot, film);
  const animatedBg =
    s.background !== "still" || (!film && (s.depth || s.camera));
  const poster = !film && (slot === "cover" || slot === "header");
  // Lakeside already has a live panorama. Only render a local photograph
  // when the scene explicitly has one; motion alone must not clone the cover.
  const image =
    s.fill === "master" &&
    (url || (!film && (animatedBg || s.transition === "zoomDeep") ? masterArt(c.theme) : null));
  const localBackground = !!image || s.fill !== "master";
  const sharedPanorama = film && !localBackground;
  const manual = ctl?.slot === slot && ctl.playhead !== undefined;
  const seek = useRef<((ms: number, total: number) => void) | null>(null);
  const soft = reading || c.theme.motion === "soft";
  // Stable signatures keep unaffected scenes running across unrelated inspector edits.
  const spec = JSON.stringify({
    s,
    tracks,
    scrollIds: tracks
      .filter((t) => cinema.tracks[t.id]?.basedOn === "scroll")
      .map((t) => t.id),
    hidden: tracks.map((t) => cinema.tracks[t.id]?.hidden),
    depths: tracks.map((t) => cinema.tracks[t.id]?.depth),
    image: !!image,
  });
  useLayoutEffect(() => {
    const { s, tracks, scrollIds, image: hasImage } = JSON.parse(spec) as {
      s: SceneStyle;
      tracks: MotionTrack[];
      scrollIds: string[];
      image: boolean;
    };
    const host = root.current!,
      doc = host.ownerDocument,
      win = doc.defaultView!;
    const media = win.matchMedia("(prefers-reduced-motion: reduce)");
    const body = host.querySelector<HTMLElement>(".cs-reveal")!;
    const animations: {
      a: Animation;
      drive: "clock" | "scroll" | "entry";
      duration: number;
    }[] = [];
    const anchors = [...host.querySelectorAll<HTMLElement>(".cs-anchor")];
    const camera = host.querySelector<HTMLElement>(".cs-camera")!;
    const previous = (
      film
        ? host
            .closest(".cine-stop")
            ?.previousElementSibling?.querySelector<HTMLElement>(".cs-host")
        : host.previousElementSibling
    ) as HTMLElement | null;
    const pin =
      s.transition === "stack" && previous?.classList.contains("cs-host")
        ? previous
        : null;
    let initialized = false,
      visible = false,
      raf = 0;
    const release = () => {
      if (pin) {
        pin.style.translate = "";
        delete pin.dataset.pinned;
      }
    };
    function animate(
      el: Element,
      frames: Keyframe[],
      options: KeyframeAnimationOptions,
      drive: "clock" | "scroll" | "entry" = "clock",
    ) {
      const a = el.animate(frames, options);
      a.pause();
      animations.push({
        a,
        drive,
        duration: Number(options.duration) + Number(options.delay ?? 0),
      });
    }
    function draw(scroll: number, entry: number, ms?: number) {
      if (media.matches || soft) return;
      const normalized = clamp(scroll);
      for (const { a, drive, duration } of animations) {
        if (drive === "clock" && ms === undefined) continue;
        a.currentTime =
          drive === "entry"
            ? duration * clamp(entry)
            : drive === "scroll" && ms === undefined
              ? duration * normalized
              : ms === duration && a.effect?.getTiming().iterations === Infinity
                ? Math.max(0, ms - 0.001)
                : ms!;
      }
      const p = normalized - 0.5;
      for (const el of anchors)
        el.style.translate = "0 " + Number(el.dataset.depth) * p + "cqh";
      const z = (s.zoom + (s.endZoom - s.zoom) * normalized) / 100;
      const focal = (a: number, b: number) => (a + (b - a) * normalized) / 100;
      const x = s.camera ? (0.5 - focal(s.x, s.endX)) * (z - 1) * 100 : 0;
      const y = s.camera ? (0.5 - focal(s.y, s.endY)) * (z - 1) * 100 : 0;
      camera.style.transform =
        "translate(" +
        x +
        "%," +
        (y + p * s.depth) +
        "%) scale(" +
        ((s.camera ? z : 1) + Math.abs(s.depth) / 100) +
        ")";
    }
    function update() {
      raf = 0;
      if (!visible || manual || soft || media.matches || doc.hidden) return;
      const r = host.getBoundingClientRect();
      const h = win.innerHeight;
      const span = Math.max(1, (Math.min(h, r.height) * s.overlap) / 100);
      if (pin) {
        // Hold the outgoing card briefly behind the new one; keep the document flow unchanged.
        const inside = clamp((h - r.top) / Math.min(h, r.height));
        const delta =
          Math.sin(inside * Math.PI) * Math.min(h, pin.offsetHeight) * 0.19;
        if (delta > 0.5) {
          pin.dataset.pinned = "true";
          pin.style.translate = "0 " + delta + "px";
        } else release();
      }
      draw((h - r.top) / (h + r.height), (h - r.top) / span);
    }
    function queue() {
      if (
        !raf &&
        visible &&
        !manual &&
        !soft &&
        !media.matches &&
        (pin ||
          s.depth ||
          s.camera ||
          s.trigger === "scroll" ||
          scrollIds.length ||
          anchors.some((el) => Number(el.dataset.depth)))
      )
        raf = win.requestAnimationFrame(update);
    }
    function sync() {
      const run = visible && !doc.hidden && !manual && !media.matches && !soft;
      if (!run) release();
      host.dataset.playing = String(run);
      for (const { a, drive } of animations) {
        if (drive !== "clock") continue;
        if (run) {
          if (a.playState !== "finished") a.play();
        } else a.pause();
      }
      queue();
    }
    let lastSeek: [number, number] | undefined;
    const clear = () => {
      for (const { a } of animations) a.cancel();
      animations.length = 0;
      release();
      camera.style.transform = "";
      anchors.forEach((el) => (el.style.translate = ""));
    };
    function setup() {
      initialized = true;
      clear();
      if (!host.animate || soft || media.matches) {
        host.dataset.playing = "false";
        return;
      }
      const entry = s.trigger === "scroll" ? "entry" : "clock";
      const options = {
        duration: s.duration,
        easing: s.curve,
        fill: "both" as const,
      };
      if (s.transition === "zoomDeep") {
        // Keep the entire form readable while the artwork zooms in, and
        // expose the same animation progress to the shared panorama.
        animate(
          host.querySelector(".cs-art")!,
          [easeKeys.zoomDeep, { transform: "scale(" + deepZoom + ")" }],
          options,
          entry,
        );
      } else if (s.transition !== "none") {
        const finish: Keyframe =
          s.transition === "curtain"
            ? { clipPath: "inset(0 0%)" }
            : { opacity: 1, transform: "none" };
        animate(body, [easeKeys[s.transition], finish], options, entry);
      }
      for (const [selector, effect] of [
        [
          ".cs-content h1,.cs-content h2,.cs-content section > div > p:first-child",
          s.title,
        ],
        [".cs-content img", s.photo],
      ] as const) {
        if (effect !== "none")
          host
            .querySelectorAll(selector)
            .forEach((el) =>
              animate(
                el,
                [introKeys[effect], { opacity: 1, transform: "none" }],
                options,
                entry,
              ),
            );
      }
      if (s.background !== "still" && (!film || s.fill !== "master" || hasImage)) {
        const push = s.background === "push";
        const transforms =
          s.background === "drift"
            ? ["scale(1.18) translateX(-6%)", "scale(1.18) translateX(6%)"]
            : push
              ? ["scale(1)", "scale(1.16)"]
              : ["scale(1.16)", "scale(1)"];
        animate(
          host.querySelector(".cs-background")!,
          transforms.map((transform) => ({ transform })),
          {
            duration: 8000,
            iterations: Infinity,
            direction: "alternate",
            easing: "ease-in-out",
          },
        );
      }
      if (s.camera && slot === "cover") {
        const pose = (x: number, y: number, z: number) => ({
          transform:
            "translate(" +
            ((50 - x) * (z - 100)) / 100 +
            "%," +
            ((50 - y) * (z - 100)) / 100 +
            "%) scale(" +
            z / 100 +
            ")",
        });
        animate(
          camera,
          [pose(s.x, s.y, s.zoom), pose(s.endX, s.endY, s.endZoom)],
          {
            duration: 8000,
            iterations: Infinity,
            direction: "alternate",
            easing: s.curve,
          },
        );
      }
      for (const t of tracks) {
        const el = host.querySelector<HTMLElement>(
          '[data-motion-id="' + t.id + '"]',
        );
        if (!el) continue;
        const scroll = scrollIds.includes(t.id);
        animate(
          el,
          keyframes(t),
          { ...timing(t), iterations: scroll ? 1 : timing(t).iterations },
          scroll ? "scroll" : "clock",
        );
      }
      host.querySelectorAll<HTMLElement>(".cs-particle").forEach((el, i) => {
        const dx = s.wind * (0.5 + (i % 5) / 7);
        const firefly = c.theme.edition && s.particles === "star";
        const drift = c.theme.edition && (s.particles === "petal" || s.particles === "leaf");
        animate(
          el,
          firefly ? [
            { transform: "translate(0,0)", opacity: 0 },
            { transform: `translate(${dx * 0.4}cqw,-6cqh)`, opacity: 0.9, offset: 0.27 },
            { transform: `translate(${-dx * 0.3}cqw,-12cqh)`, opacity: 0.25, offset: 0.52 },
            { transform: `translate(${dx * 0.6}cqw,-17cqh)`, opacity: 0.95, offset: 0.74 },
            { transform: `translate(${dx}cqw,-24cqh)`, opacity: 0 },
          ] : [
            { transform: "translate(0,-30px) rotate(0deg)", opacity: 0 },
            { opacity: 0.88, offset: 0.22 },
            ...(drift ? [
              { transform: `translate(${dx * 0.3 + 4}cqw,28cqh) rotate(116deg) scaleX(.45)`, offset: 0.29 },
              { transform: `translate(${dx * 0.65 - 5}cqw,68cqh) rotate(240deg) scaleX(1)`, offset: 0.64 },
            ] : []),
            { opacity: 0.65, offset: 0.78 },
            {
              transform:
                "translate(" +
                dx +
                "cqw,110cqh) rotate(" +
                (180 + (i % 5) * 90) +
                "deg)",
              opacity: 0,
            },
          ],
          {
            duration: s.speed * 1000 * (0.8 + (i % 7) / 15),
            delay: (-s.speed * 1000 * ((i * 37) % 101)) / 101,
            iterations: Infinity,
          },
        );
      });
      sync();
      if (lastSeek) seek.current?.(...lastSeek);
    }
    seek.current = (ms, total) => {
      lastSeek = [ms, total];
      draw(ms / total, ms / s.duration, ms);
      if (film) {
        host.dataset.progress = String(ms / total);
        host.dispatchEvent(new win.Event("ryne-seek", { bubbles: true }));
      }
    };
    // Prepare a scene when it enters the viewport. Avoid building every animation on initial load.
    if (manual || slot === "cover") setup();
    const observer = new win.IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!initialized && visible) setup();
      else sync();
    });
    const motionPreference = () => {
      if (initialized) setup();
    };
    observer.observe(host);
    win.addEventListener("scroll", queue, true);
    win.addEventListener("resize", queue);
    doc.addEventListener("visibilitychange", sync);
    media.addEventListener("change", motionPreference);
    return () => {
      clear();
      delete host.dataset.progress;
      seek.current = null;
      observer.disconnect();
      win.cancelAnimationFrame(raf);
      win.removeEventListener("scroll", queue, true);
      win.removeEventListener("resize", queue);
      doc.removeEventListener("visibilitychange", sync);
      media.removeEventListener("change", motionPreference);
    };
  }, [spec, soft, manual, slot, film, c.theme.edition]);
  useLayoutEffect(() => {
    if (!manual || !ctl?.playhead) return;
    const head = ctl.playhead;
    const renderTime = () => seek.current?.(head.read(), ctl.length);
    renderTime();
    return head.subscribe(renderTime);
  }, [ctl, manual, spec, soft]);
  const fill =
    s.fill === "solid"
      ? s.from
      : s.fill === "gradient"
        ? "linear-gradient(" + s.angle + "deg," + s.from + "," + s.to + ")"
        : undefined;
  return (
    <div
      className="cs-host"
      data-shot={slot}
      data-transition={s.transition}
      ref={root}
      data-poster={poster}
      data-film={film}
      data-local-background={localBackground}
      data-shared-panorama={sharedPanorama}
      data-fill={s.fill}
      data-reading={reading}
    >
      <div className="cs-reveal">
        <div className="cs-art" aria-hidden="true">
          <div className="cs-camera">
            <div className="cs-background" style={{ background: fill }}>
              {image && (
                <img
                  src={image}
                  data-illustration={
                    poster && image === masterArt(c.theme)
                      ? c.theme.scene
                      : undefined
                  }
                  alt=""
                  loading={slot === "cover" ? "eager" : "lazy"}
                  style={{
                    objectPosition: "50% " + props.focus + "%",
                    scale: String(props.zoom / 100),
                    filter: props.blur
                      ? "blur(" + props.blur + "px)"
                      : undefined,
                  }}
                />
              )}
            </div>
          </div>
          {((image && !poster) ||
            (c.theme.scene === "aurora-film" && s.fill === "master")) &&
            <div className="cs-scrim" />}
          {!!props.glare && (
            <div className="cs-glare" style={{ opacity: props.glare / 100 }} />
          )}
          {!!s.shade && (
            <div style={{ background: "black", opacity: s.shade / 100 }} />
          )}
          {!!s.light && (
            <div className="cs-light" style={{ opacity: s.light / 100 }} />
          )}
          {!soft && s.particles !== "none" && (
            <div className="cs-dust" data-kind={s.particles}>
              {Array.from({ length: s.count }, (_, i) => (
                <i
                  className="cs-particle"
                  key={i}
                  style={{
                    left: ((i * 61 + 14) % 100) + "%",
                    top: c.theme.edition && s.particles === "star" ? (12 + ((i * 37) % 97)) + "%" : undefined,
                    width: s.radius * (0.72 + (i % 4) * 0.2),
                    color: s.color,
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <div className="cs-content">{children}</div>
        <div data-motion-slot={slot} className="cs-ornaments">
          {tracks.map((t) => (
            <Ornament key={t.id} track={t} content={c} />
          ))}
        </div>
      </div>
    </div>
  );
}
