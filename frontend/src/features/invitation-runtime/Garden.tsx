import { MapArt } from "./Scenery";
import { fmtDate, zone } from "./time";
import { useRef, useState } from "react";
import type { InvitationContent } from "@/types";

import type { Destination } from "./sections";
const directions = [
  ["ArrowLeft", "←", -6, 0],
  ["ArrowUp", "↑", 0, -6],
  ["ArrowDown", "↓", 0, 6],
  ["ArrowRight", "→", 6, 0],
] as const;
const clamp = (n: number) => Math.max(6, Math.min(94, n));

export default function Garden({
  content: c,
  sections,
  visit,
}: {
  content: InvitationContent;
  sections: Destination[];
  visit: (key: Destination) => void;
}) {
  const isometric = c.theme.scene === "little";
  const [[x, y], place] = useState(isometric ? [53, 84] : [50, 80]);
  const plane = useRef<HTMLDivElement>(null);
  const [overview, setOverview] = useState(false);
  const scale = isometric && !overview ? 1.15 : 1;
  // Walkable land of the versioned island illustration. Buildings, pond and sea are blocked.
  const paths = [
    [53, 84, 13, 8],
    [45, 73, 12, 9],
    [44, 61, 14, 13],
    [50, 49, 22, 15],
    [39, 38, 15, 6],
    [62, 37, 13, 11],
    [52, 24, 8, 15],
    [73, 29, 8, 8],
  ];
  const walkable = (a: number, b: number) =>
    !isometric ||
    paths.some(
      ([cx, cy, rx, ry]) => ((a - cx) / rx) ** 2 + ((b - cy) / ry) ** 2 <= 1,
    );
  function walk(dx: number, dy: number) {
    place(([a, b]) => {
      const nx = clamp(a + dx),
        ny = clamp(b + dy);
      return walkable(nx, ny) ? [nx, ny] : [a, b];
    });
  }
  function land(a: number, b: number): [number, number] {
    if (walkable(a, b)) return [a, b];
    let best: [number, number] = [x, y],
      distance = Infinity;
    for (let yy = 6; yy <= 94; yy += 2)
      for (let xx = 6; xx <= 94; xx += 2) {
        const d = (xx - a) ** 2 + (yy - b) ** 2;
        if (d < distance && walkable(xx, yy)) {
          best = [xx, yy];
          distance = d;
        }
      }
    return best;
  }
  // A small camera movement keeps every map hotspot reachable without a forced game.
  const offset = (n: number) =>
    -Math.min((scale - 1) * 100, Math.max(0, (n / 100) * (scale - 1) * 100));

  const schedule =
    c.hiddenSections.includes("schedule") ||
    !c.sectionsOrder.includes("schedule")
      ? undefined
      : c.schedules.find((s) => s.date);
  const spots = (
    [
      {
        x: 22,
        y: 37,
        name: c.theme.scene ? "Acara" : "Pendopo",
        key: "schedule",
        text: schedule
          ? [
              schedule.title,
              fmtDate(schedule.date),
              schedule.startTime,
              zone(schedule.timezone).label,
            ].join(" · ")
          : c.cover.subtitle,
      },
      {
        x: 77,
        y: 35,
        name: "Gerbang",
        key: "schedule",
        text: schedule
          ? [schedule.venueName, schedule.address].filter(Boolean).join(", ")
          : "",
      },
      {
        x: 51,
        y: 66,
        name: "Taman",
        key: "opening",
        text: c.hiddenSections.includes("opening") ? "" : c.opening.greeting,
      },
      { x: 18, y: 74, name: "Pos", key: "rsvp", text: "Konfirmasi kehadiran" },
      {
        x: 80,
        y: 75,
        name: "Danau",
        key: "guestbook",
        text: "Kirim ucapan dan doa",
      },
      {
        x: 51,
        y: 17,
        name: "Galeri",
        key: "gallery",
        text: "Lihat foto dan video",
      },
    ] as const
  ).filter((s) => s.text && sections.includes(s.key));
  const active = spots.find((s) => Math.hypot(x - s.x, y - s.y) < 11);
  return (
    <div className="mx-auto mb-6 max-w-md" data-testid="garden">
      <h2 className="font-heading text-2xl">
        {c.theme.worldTitle ?? "Taman Senja"}
      </h2>
      <p className="my-3 text-sm">
        Ketuk tempat untuk membuka informasi, atau gunakan panah untuk berjalan.
        Semua bagian juga tersedia di menu.
      </p>
      <div
        tabIndex={0}
        aria-label="Peta taman"
        className="relative aspect-square overflow-hidden rounded-[2rem] bg-[#b6ca97]"
        onKeyDown={(e) => {
          const d = directions.find((a) => a[0] === e.key);
          if (d) {
            e.preventDefault();
            walk(d[2], d[3]);
          }
        }}
        onClick={(e) => {
          const r = (plane.current ?? e.currentTarget).getBoundingClientRect();
          place(
            land(
              clamp(((e.clientX - r.left) * 100) / r.width),
              clamp(((e.clientY - r.top) * 100) / r.height),
            ),
          );
        }}
      >
        <div
          ref={plane}
          data-testid="garden-camera"
          className="absolute origin-top-left transition-[transform] duration-300 motion-reduce:transition-none"
          style={{
            width: scale * 100 + "%",
            height: scale * 100 + "%",
            transform:
              "translate(" +
              offset(x) / scale +
              "%, " +
              offset(y) / scale +
              "%)",
          }}
        >
          {c.theme.scene ? (
            <MapArt content={c} />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 400 400"
              className="absolute inset-0 w-full"
            >
              <rect width="400" height="130" fill="#f6d3a6" />
              <g
                className="travel"
                style={{ transform: "translateX(" + (50 - x) * 0.32 + "px)" }}
              >
                <circle cx="175" cy="45" r="31" fill="#fff4bc" />
                <path d="M-40 85Q65 -14 172 70T440 33V130H-40" fill="#89a691" />
                <path d="M-40 99Q84 20 205 89T440 62V125H-40" fill="#497869" />
              </g>
              <path
                d="M201 415Q143 336 207 261T91 147M207 261Q336 232 307 140"
                fill="none"
                stroke="#f0dba8"
                strokeWidth="34"
              />
              <ellipse
                cx="322"
                cy="308"
                rx="53"
                ry="38"
                fill="#75afac"
                stroke="#ede1b6"
                strokeWidth="6"
              />
              {[
                [88, 119],
                [308, 110],
              ].map(([a, b]) => (
                <g key={a} transform={"translate(" + a + " " + b + ")"}>
                  <path d="M-41 16V-22H41V16" fill="#ffe0a8" />
                  <path
                    d="M-58 -16Q-12 -34 0 -63Q16 -34 58 -16Z"
                    fill="#974e3e"
                  />
                  <path d="M-46 -18H46" stroke="#d58c55" strokeWidth="6" />
                  <path d="M-12 16V-1A12 12 0 0 1 12 -1V16" fill="#573f39" />
                </g>
              ))}
              {[
                [28, 87],
                [145, 95],
                [234, 112],
                [370, 102],
                [28, 211],
                [78, 261],
                [121, 315],
                [336, 200],
                [382, 227],
                [55, 367],
                [275, 376],
                [204, 245],
              ].map(([a, b], i) => (
                <g key={a} transform={"translate(" + a + " " + b + ")"}>
                  <ellipse rx="23" ry="8" fill="#739465" />
                  <path d="M0 0V-41" stroke="#76503c" strokeWidth="7" />
                  <circle
                    cy="-39"
                    r="26"
                    fill={i % 3 ? "#39705a" : "#c67875"}
                  />
                  <circle
                    cx="-7"
                    cy="-47"
                    r="19"
                    fill={i % 3 ? "#639357" : "#f0aaa0"}
                  />
                </g>
              ))}
              <g
                className="travel"
                style={{ transform: "translateX(" + (50 - x) * -0.28 + "px)" }}
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <circle
                    key={n}
                    cx={n * 53 - 10}
                    cy={400 + (n % 2) * 14}
                    r="33"
                    fill="#365c49"
                  />
                ))}
              </g>
            </svg>
          )}
          {spots.map((s) => (
            <button
              key={s.name}
              className="absolute min-h-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#273d32] px-3 py-2 text-xs text-white"
              style={{ left: s.x + "%", top: s.y + "%" }}
              onClick={(e) => {
                e.stopPropagation();
                place(land(s.x, s.y));
                visit(s.key);
              }}
            >
              {s.name}
            </button>
          ))}
          <svg
            aria-hidden="true"
            viewBox="0 0 32 42"
            className="travel pointer-events-none absolute w-8 -translate-x-1/2 -translate-y-1/2"
            data-testid="world-character"
            style={{ left: x + "%", top: y + "%" }}
          >
            <ellipse cx="16" cy="36" rx="12" ry="4" fill="#33483b66" />
            <path
              d="M10 35V24H22V35"
              fill="none"
              stroke="#44342d"
              strokeWidth="5"
            />
            <path d="M12 14H20L28 30H4Z" fill="#fff9db" stroke="#9f5e45" />
            <circle cx="16" cy="12" r="10" fill="#ffcea0" />
            <path d="M5 15Q0 -3 19 1Q30 2 27 17L18 8Z" fill="#54392d" />
            <path d="M13 13v3m7 -3v3" stroke="#41302a" strokeWidth="2" />
          </svg>
        </div>
        {isometric && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOverview((v) => !v);
            }}
            className="absolute right-2 top-2 rounded-full bg-white/90 px-3 py-2 text-xs text-[#243d30]"
          >
            {overview ? "Ikuti karakter" : "Peta penuh"}
          </button>
        )}
      </div>
      <div className="my-3 flex justify-center gap-2">
        {directions.map(([key, label, a, b]) => (
          <button
            key={key}
            aria-label={key}
            className="size-11 rounded-full border"
            onClick={() => walk(a, b)}
          >
            {label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="min-h-14 break-words">
        {active ? "Dekat " + active.name : "Pilih lokasi atau jelajahi jalan."}
      </p>
      {active && (
        <button
          type="button"
          className="min-h-11 underline"
          onClick={() => visit(active.key)}
        >
          Buka {active.name}
        </button>
      )}
    </div>
  );
}
