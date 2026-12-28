import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react-upstream";
import type { InvitationContent } from "@/types";
import { camera, camp, lake, type Shot } from "./lakesideCamera";
import { fmtDate, zone } from "./time";
import { visibleSections, type Destination } from "./sections";

type Chapter = {
  label: string;
  title: string;
  lines: string[];
  shot: Shot;
  duration: number;
};
function chapters(c: InvitationContent) {
  const list: Chapter[] = [
    {
      label: "Undangan",
      title: c.cover.title,
      lines: [c.cover.subtitle],
      shot: lake,
      duration: 5200,
    },
  ];
  if (c.opening.quote || c.opening.greeting)
    list.push({
      label: "",
      title: "",
      lines: [c.opening.quote || c.opening.greeting],
      shot: { ...lake, x: 0.56, y: 0.63, zoom: 1.54 },
      duration: 10500,
    });
  const { bride, groom, organizerName } = c.organizer;
  const people = [bride, groom].filter((person) => person.name);
  if (people.length) {
    people.forEach((person) =>
      list.push({
        label: "",
        title: person.name,
        lines: [person.parents],
        shot: {
          ...camp,
          x: person === bride ? 0.377 : 0.462,
          y: 0.42,
          zoom: 1.3,
        },
        duration: 6200,
      }),
    );
  } else
    list.push({
      label: "",
      title: organizerName || c.cover.title,
      lines: [],
      shot: camp,
      duration: 6000,
    });
  for (const [i, s] of c.schedules.entries()) {
    list.push({
      label: "Catat tanggalnya",
      title: s.title,
      lines: [
        fmtDate(s.date),
        s.startTime &&
          s.startTime +
            (s.endTime ? " – " + s.endTime : "") +
            " " +
            zone(s.timezone).label,
        s.venueName,
        s.address,
      ],
      shot: { ...camp, x: i % 2 ? 0.89 : 0.117, zoom: 1.08 },
      duration: 8200,
    });
  }
  list.push({
    label: "",
    title: c.cover.title,
    lines: [c.cover.subtitle],
    shot: camp,
    duration: 5600,
  });
  list.push({
    label: "",
    title: c.closing.message ? "Terima kasih" : c.cover.title,
    lines: [c.closing.message],
    shot: lake,
    duration: 8300,
  });
  return list;
}

export default function Lakeside({
  content,
  compact,
}: {
  content: InvitationContent;
  compact: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const slides = useMemo(() => chapters(content), [content]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, reduce] = useState(true);
  const [done, finish] = useState(false);
  const [ready, load] = useState(false);
  const [onscreen, show] = useState(true);
  const [missing, fail] = useState(false);
  const cameraRef = useRef<ReturnType<typeof camera>>(undefined);
  const current = Math.min(index, slides.length - 1);
  const active = slides[current];
  const previous = useRef<Shot>(lake);
  const still = reduced || content.theme.motion === "soft";
  const playing = !paused && !still && !done && ready && onscreen;
  function go(target: number) {
    elapsed.current = 0;
    previous.current = paused ? slides[target].shot : active.shot;
    setIndex(target);
    finish(false);
  }
  useEffect(() => {
    const el = canvas.current!;
    const view = el.ownerDocument.defaultView!;
    const media = view.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => reduce(media.matches);
    update();
    media.addEventListener("change", update);
    const observer = new view.IntersectionObserver(
      ([entry]) => show(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(el);
    const vista = new view.Image(),
      panorama = new view.Image();
    vista.src = "/covers/aurora-film.webp";
    panorama.src = "/covers/aurora-camp.webp";
    let live = true;
    Promise.all([vista.decode(), panorama.decode()])
      .then(() => {
        if (!live) return;
        cameraRef.current = camera(el, vista, panorama);
        if (!cameraRef.current) fail(true);
        else load(true);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      observer.disconnect();
      media.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    const scene = cameraRef.current;
    if (!scene || !ready) return;
    const el = canvas.current!,
      view = el.ownerDocument.defaultView!;
    let frame = 0,
      last = 0;
    const start = slides
      .slice(0, current)
      .reduce((ms, s) => ms + s.duration, 0);
    const draw = () => {
      const progress = Math.min(1, elapsed.current / active.duration);
      scene.draw(
        previous.current,
        active.shot,
        progress,
        (start + elapsed.current) / 1000,
        still,
      );
      if (fill.current)
        fill.current.style.transform =
          "scaleX(" + (current + (still ? 1 : progress)) / slides.length + ")";
    };
    const observer = new view.ResizeObserver(() => {
      scene.resize();
      draw();
    });
    observer.observe(el);
    scene.resize();
    draw();
    const tick = (time: number) => {
      if (!last) last = time;
      if (time - last >= 32) {
        elapsed.current += Math.min(time - last, 80);
        last = time;
        draw();
        if (elapsed.current >= active.duration) {
          if (current === slides.length - 1) finish(true);
          else {
            previous.current = active.shot;
            elapsed.current = 0;
            setIndex(current + 1);
          }
          return;
        }
      }
      frame = view.requestAnimationFrame(tick);
    };
    if (playing) frame = view.requestAnimationFrame(tick);
    return () => {
      view.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [active, current, playing, ready, slides, still]);
  const sections = visibleSections(content);
  function jump(key: Destination) {
    setPaused(true);
    const node = root.current?.parentElement?.querySelector<HTMLElement>(
      '[data-testid="inv-section-' + key + '"]',
    );
    if (node) {
      node.tabIndex = -1;
      node.focus({ preventScroll: true });
      node.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }
  const fallback = sections.includes("schedule")
    ? "schedule"
    : sections.find((k) => k !== "rsvp");
  const mainStyle = {
    "--film-size": (content.theme.titleScale ?? 100) / 100,
  } as CSSProperties;
  return (
    <div
      ref={root}
      data-testid="lakeside"
      className={"lake-stage" + (compact ? " lake-compact" : "")}
      style={mainStyle}
    >
      <div
        className="lake-aperture"
        data-still={still}
        data-playing={playing}
        data-place={active.shot.place}
      >
        <canvas ref={canvas} aria-hidden="true" />
        <div className="lake-vignette" aria-hidden="true" />
        <h1 className="sr-only" data-testid="inv-title">
          {content.cover.title}
        </h1>
        <div className="lake-control">
          <button
            type="button"
            aria-label="Adegan sebelumnya"
            disabled={!current}
            onClick={() => go(current - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <span>
            {current + 1} / {slides.length}
          </span>
          <button
            type="button"
            aria-label="Adegan berikutnya"
            disabled={current === slides.length - 1}
            onClick={() => go(current + 1)}
          >
            <ChevronRight size={18} />
          </button>
          {!still && ready && (
            <button
              type="button"
              aria-label={
                done ? "Putar ulang" : paused ? "Lanjutkan film" : "Jeda film"
              }
              onClick={() => {
                if (done) go(0);
                setPaused(!done && !paused);
              }}
            >
              {done ? (
                <RotateCcw size={15} />
              ) : paused ? (
                <Play size={15} />
              ) : (
                <Pause size={15} />
              )}
            </button>
          )}
        </div>
        <div className="lake-bar" aria-hidden="true">
          <div ref={fill} />
        </div>
        <div
          key={current}
          data-testid="film-caption"
          className="lake-words"
          data-intro={current === 0}
          aria-live={playing ? "off" : "polite"}
        >
          {active.label && <small>{active.label}</small>}
          {active.title && <h2>{active.title}</h2>}
          {active.lines.map((line, i) => line && <p key={i}>{line}</p>)}
        </div>
        <div className="lake-links">
          {missing && (
            <p role="status">
              Panorama tidak tersedia. Geser ke bawah untuk membaca undangan.
            </p>
          )}
          {fallback && (
            <button type="button" onClick={() => jump(fallback)}>
              {fallback === "schedule" ? "Jadwal & lokasi" : "Baca undangan"}
            </button>
          )}
          {sections.includes("rsvp") && (
            <button type="button" onClick={() => jump("rsvp")}>
              RSVP
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
