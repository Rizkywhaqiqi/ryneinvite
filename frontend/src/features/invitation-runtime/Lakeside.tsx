import { bundled } from "@/features/media/bundled";
import { CinematicScene } from "./CinematicScene";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
} from "lucide-react-upstream";
import type { InvitationContent } from "@/types";
import { camera, camp, lake, type Shot } from "./lakesideCamera";
import { destinations, type Destination } from "./sections";
import { artwork } from "../studio/manifest";
import { backdrop } from "../studio/models";
import { deepZoom } from "../studio/cinema";
import { FilmPopup } from "./FilmPopup";
import { popupDestinations } from "./filmPopupState";
import { StudioClock } from "./studioClock";

type Stop = Destination | "intro";
type Props = {
  content: InvitationContent;
  sections: Destination[];
  renderSection: (key: Destination) => ReactNode;
};
const shots: Partial<Record<Stop, Shot>> = {
  intro: lake,
  opening: { ...lake, x: 0.56, y: 0.63, zoom: 1.4 },
  couple: { ...camp, x: 0.42, y: 0.43, zoom: 1.12 },
  story: { ...camp, x: 0.46, y: 0.52, zoom: 1.2 },
  schedule: { ...camp, x: 0.13, y: 0.5, zoom: 1.04 },
  countdown: { ...camp, x: 0.87, y: 0.47, zoom: 1.08 },
  gallery: { ...camp, x: 0.87, y: 0.5, zoom: 1.04 },
  rsvp: { ...camp, x: 0.78, y: 0.5, zoom: 1.04 },
  guestbook: { ...camp, x: 0.13, y: 0.5, zoom: 1.04 },
  closing: lake,
};
const interactive = new Set<Stop>([
  "schedule",
  "gallery",
  "rsvp",
  "gift",
  "contact",
  "guestbook",
]);
const names: Record<Stop, string> = {
  ...destinations,
  intro: "Awal cerita",
  rsvp: "RSVP",
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** Sections own the data exactly once. The scenery follows their physical scroll positions. */
export default function Lakeside({
  content: c,
  sections,
  renderSection,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Stop>("intro");
  const [menu, setMenu] = useState(false);
  const [reading, setReading] = useState(false);
  const editing = !!useContext(StudioClock)?.playhead;
  const popups = popupDestinations(c, sections);
  const keys: Stop[] = ["intro", ...sections];
  const signature = keys.join("|");
  const film = c.theme.scene === "aurora-film";
  const vista =
    artwork(c.theme.sceneAssets?.vista) ||
    (film
      ? bundled("/covers/aurora-film.webp")
      : c.cover.image ||
        artwork(c.theme.asset) ||
        (c.theme.scene
          ? backdrop(c.theme.scene)
          : bundled("/covers/savana.svg")));
  const panorama =
    artwork(c.theme.sceneAssets?.panorama) ||
    (film ? bundled("/covers/aurora-camp.webp") : vista);
  const settings = useRef(c.theme.cinema?.sections);
  useEffect(() => {
    settings.current = c.theme.cinema?.sections;
    const el = root.current;
    if (el)
      el.dispatchEvent(new el.ownerDocument.defaultView!.Event("ryne-seek"));
  }, [c.theme.cinema?.sections]);
  useEffect(() => {
    const host = root.current!,
      stage = world.current!,
      cv = canvas.current!;
    const win = host.ownerDocument.defaultView!;
    const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
    const stops = Array.from(
      host.querySelectorAll<HTMLElement>("[data-cine-stop]"),
    );
    const ims = [new win.Image(), new win.Image()];
    let disposed = false,
      frame = 0,
      engine: ReturnType<typeof camera>,
      dirty = true,
      last = 0,
      shown = true;
    let manualStop = host.querySelector<HTMLElement>(".cs-host[data-progress]");
    function seek() {
      manualStop = host.querySelector<HTMLElement>(".cs-host[data-progress]");
      queue();
    }
    host.addEventListener("ryne-seek", seek);
    function draw(ms: number) {
      frame = 0;
      if (disposed || (!shown && !reading)) return;
      if (ms - last < 32 && !dirty) {
        frame = win.requestAnimationFrame(draw);
        return;
      }
      last = ms;
      const box = stage.getBoundingClientRect();
      const height = reading ? win.innerHeight : box.height;
      const marker = reading ? height * 0.45 : box.top + height * 0.45;
      const rect = host.getBoundingClientRect();
      if (
        rect.bottom <= 0 ||
        rect.top >= win.innerHeight ||
        host.ownerDocument.hidden
      )
        return;
      let index = 0,
        progress = 0;
      for (let i = 1; i < stops.length; i++) {
        const y = stops[i].getBoundingClientRect().top;
        if (y <= marker) index = i;
        else {
          progress = clamp(1 - (y - marker) / Math.max(1, height * 0.7));
          break;
        }
      }
      if (progress >= 0.5 && index < stops.length - 1)
        setActive(stops[index + 1].dataset.cineStop as Stop);
      else setActive(stops[index]?.dataset.cineStop as Stop);
      if (rail.current)
        rail.current.style.transform =
          "scaleX(" + (index + progress) / Math.max(1, stops.length - 1) + ")";
      const fromKey = stops[index]?.dataset.cineStop as Stop;
      const toKey = stops[Math.min(index + 1, stops.length - 1)]?.dataset
        .cineStop as Stop;
      const still = reading || reduced.matches || c.theme.motion === "soft";
      const from = shots[fromKey] ?? camp,
        to = shots[toKey] ?? camp;
      if (!reading && engine && (dirty || (!still && film))) {
        const shotA = film
          ? from
          : {
              ...lake,
              y: 0.4 + (index % 3) * 0.13,
              zoom: 1.08 + (index % 3) * 0.09,
            };
        const shotB = film
          ? to
          : {
              ...lake,
              y: 0.4 + ((index + 1) % 3) * 0.13,
              zoom: 1.08 + ((index + 1) % 3) * 0.09,
            };
        function edited(
          key: Stop,
          base: Shot,
          stop: HTMLElement,
          manual?: number,
        ) {
          const cfg = settings.current?.[key === "intro" ? "header" : key];
          if (!cfg || still) return base;
          const shared = stop.querySelector('[data-shared-panorama="true"]');
          if (!shared) return base;
          if (!cfg.camera && !cfg.depth && cfg.background === "still" && cfg.transition !== "zoomDeep") return base;
          const rect = stop.getBoundingClientRect();
          const progress =
            manual ?? clamp((height - rect.top) / (height + rect.height));
          const at = (a: number, b: number) => (a + (b - a) * progress) / 100;
          const drift = cfg.background === "drift" ? (progress - 0.5) * 0.1 : 0;
          const zoom = cfg.background === "push" ? progress * 0.16
            : cfg.background === "pull" ? (1 - progress) * 0.16 : 0;
          const progressDeep = cfg.transition === "zoomDeep"
            ? shared.querySelector(".cs-art")?.getAnimations()[0]?.effect?.getComputedTiming().progress ?? 0
            : 0;
          return {
            ...base,
            x: clamp((cfg.camera ? at(cfg.x, cfg.endX) : base.x) + drift),
            y: clamp(
              (cfg.camera ? at(cfg.y, cfg.endY) : base.y) +
                ((progress - 0.5) * cfg.depth) / 100,
            ),
            zoom:
              ((cfg.camera ? at(cfg.zoom, cfg.endZoom) : base.zoom) +
              Math.abs(cfg.depth) / 100 + zoom) * (1 + (deepZoom - 1) * progressDeep),
          };
        }
        const seek = manualStop?.dataset.progress;
        const stop = manualStop?.closest<HTMLElement>("[data-cine-stop]");
        if (seek !== undefined && stop && !still) {
          const key = stop.dataset.cineStop as Stop;
          const pose = edited(
            key,
            film ? (shots[key] ?? camp) : lake,
            stop,
            Number(seek),
          );
          engine.draw(pose, pose, 0, Number(seek) * 8, false);
        } else
          engine.draw(
            edited(fromKey, shotA, stops[index]),
            edited(toKey, shotB, stops[index + 1] ?? stops[index]),
            still ? (progress >= 0.5 ? 1 : 0) : progress,
            film ? ms / 1000 : 0,
            still,
          );
      }
      dirty = false;
      // No continuous work for regular Story or reduced motion.
      if (!still && film && !manualStop)
        frame = win.requestAnimationFrame(draw);
    }
    function queue() {
      dirty = true;
      if (!frame) frame = win.requestAnimationFrame(draw);
    }
    const resize = new win.ResizeObserver(() => {
      engine?.resize();
      queue();
    });
    resize.observe(stage);
    const observer = new win.IntersectionObserver(([entry]) => {
      shown = entry.isIntersecting;
      if (shown) queue();
    });
    observer.observe(stage);
    win.addEventListener("scroll", queue, true);
    win.addEventListener("resize", queue);
    host.ownerDocument.addEventListener("visibilitychange", queue);
    reduced.addEventListener("change", queue);
    ims[0].src = vista;
    ims[1].src = panorama;
    Promise.all(ims.map((i) => i.decode()))
      .then(() => {
        if (disposed) return;
        engine = camera(cv, ims[0], ims[1], film);
        engine?.resize();
        queue();
      })
      .catch(() => queue());
    queue();
    return () => {
      host.removeEventListener("ryne-seek", seek);
      disposed = true;
      win.cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      win.removeEventListener("scroll", queue, true);
      win.removeEventListener("resize", queue);
      host.ownerDocument.removeEventListener("visibilitychange", queue);
      reduced.removeEventListener("change", queue);
    };
  }, [signature, vista, panorama, film, reading, c.theme.motion]);
  function go(key: Stop) {
    setMenu(false);
    const el = root.current?.querySelector<HTMLElement>(
      '[data-cine-stop="' + key + '"]',
    );
    if (el) {
      el.scrollIntoView({ block: "start", behavior: "instant" });
      el.focus({ preventScroll: true });
    }
  }
  const wrap = (key: Stop, children: ReactNode) =>
    c.theme.cinema ? (
      <CinematicScene
        content={c}
        film
        reading={reading}
        slot={key === "intro" ? "header" : key}
      >
        {children}
      </CinematicScene>
    ) : (
      children
    );
  const intro = (
    <>
      <div className="cine-intro-copy">
        <p>Undangan</p>
        <h1 data-testid="inv-title">{c.cover.title}</h1>
        <p>{c.cover.subtitle}</p>
      </div>
      {c.theme.cinema && !editing && (
        <div className="cine-read-access">
          <button type="button" onClick={() => setReading(!reading)} aria-pressed={reading}>
            {reading ? "Kembali ke adegan" : "Baca langsung"}
          </button>
        </div>
      )}
      {keys[1] && (
        <button type="button" className="cine-next" onClick={() => go(keys[1])}>
          Jelajahi cerita <ArrowDown size={15} />
        </button>
      )}
    </>
  );
  const index = Math.max(0, keys.indexOf(active));
  const layer = active === "intro" ? c.theme.layers?.header : c.theme.layers?.[active];
  return (
    <div
      ref={root}
      className="cine-world"
      data-testid="lakeside"
      data-experience={film ? "interactive-film" : "story"}
      data-reading={reading}
      data-active={active}
      style={
        {
          "--cine-vista": "url(" + JSON.stringify(vista) + ")",
          "--cine-title": (c.theme.titleScale ?? 100) / 100,
        } as CSSProperties
      }
    >
      <div ref={world} className="cine-scenery" aria-hidden="true">
        <canvas
          ref={canvas}
          style={{
            filter: layer?.blur && (!c.theme.cinema || !layer.asset) ? "blur(" + layer.blur + "px)" : undefined,
          }}
        />
        <div className="cine-shade" />
        {!c.theme.cinema && !!layer?.glare && (
          <div className="cine-glare" style={{ opacity: layer.glare / 100 }} />
        )}
      </div>
      <div className="cine-path">
        {!c.theme.cinema && <nav className="cine-nav" aria-label="Menu adegan">
          <div className="cine-nav-line">
            <button
              type="button"
              aria-label="Adegan sebelumnya"
              disabled={index === 0}
              onClick={() => go(keys[index - 1])}
            >
              <ChevronLeft size={19} />
            </button>
            <span aria-live="off">{names[active]}</span>
            <button
              type="button"
              aria-label="Adegan berikutnya"
              disabled={index === keys.length - 1}
              onClick={() => go(keys[index + 1])}
            >
              <ChevronRight size={19} />
            </button>
            <button
              type="button"
              aria-label={menu ? "Tutup menu" : "Buka menu adegan"}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
          <div className="cine-rail" aria-hidden="true">
            <div ref={rail} />
          </div>
          <div className="cine-shortcuts">
            {sections.includes("schedule") && (
              <button
                type="button"
                data-testid="visit-schedule"
                onClick={() => go("schedule")}
              >
                Jadwal & lokasi
              </button>
            )}
            {sections.includes("rsvp") && (
              <button
                type="button"
                data-testid="visit-rsvp"
                onClick={() => go("rsvp")}
              >
                RSVP
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMenu(false);
                setReading(!reading);
              }}
            >
              {reading ? "Kembali ke adegan" : "Mode baca"}
            </button>
          </div>
          {menu && (
            <div className="cine-menu">
              {keys.map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-current={active === k ? "location" : undefined}
                  data-testid={
                    k === "schedule" || k === "rsvp" ? undefined : "visit-" + k
                  }
                  onClick={() => go(k)}
                >
                  {names[k]}
                </button>
              ))}
            </div>
          )}
        </nav>}
        <div className="cine-scenes">
          <article
            className="cine-stop cine-intro"
            data-cine-stop="intro"
            tabIndex={-1}
          >
            {wrap("intro", intro)}
          </article>
          {sections.map((k) => (
            <article
              key={k}
              className={
                "cine-stop cine-" +
                k +
                (interactive.has(k) ? " cine-interaction" : "")
              }
              data-cine-stop={k}
              tabIndex={-1}
            >
              {wrap(k, popups.has(k) && !reading && !editing
                ? <FilmPopup destination={k}>{renderSection(k)}</FilmPopup>
                : <div className="cine-copy">{renderSection(k)}</div>)}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
