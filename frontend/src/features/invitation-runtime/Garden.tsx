import { MapArt } from "./Scenery";
import { fmtDate, zone } from "./time";
import { useRef, useState } from "react";
import type { InvitationContent } from "@/types";

import type { Destination } from "./sections";
import { cameraOffset, spawn, vectors, type Direction } from "./worldNavigation";
import { useWorldMovement } from "./useWorldMovement";
import "./world-navigation.css";
const directions = [
  ["ArrowLeft", "←", "Kiri"],
  ["ArrowUp", "↑", "Atas"],
  ["ArrowDown", "↓", "Bawah"],
  ["ArrowRight", "→", "Kanan"],
] as const;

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
  const plane = useRef<HTMLDivElement>(null);
  const movement = useWorldMovement(isometric ? spawn : [50, 80], isometric, plane);
  const [x,y] = movement.position;
  const [overview, setOverview] = useState(false);
  const scale = isometric && !overview ? 1.42 : 1;
  function open(key: Destination) { movement.stop(); visit(key); }

  const schedule =
    c.hiddenSections.includes("schedule") ||
    !c.sectionsOrder.includes("schedule")
      ? undefined
      : c.schedules.find((s) => s.date);
  const spots = (
    [
      {
        x: 32,
        y: 39,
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
        x: 72,
        y: 29,
        name: "Gerbang",
        key: "schedule",
        text: schedule
          ? [schedule.venueName, schedule.address].filter(Boolean).join(", ")
          : "",
      },
      {
        x: 59,
        y: 43,
        name: "Taman",
        key: "opening",
        text: c.hiddenSections.includes("opening") ? "" : c.opening.greeting,
      },
      { x: 32, y: 78, name: "Pos", key: "rsvp", text: "Konfirmasi kehadiran" },
      {
        x: 49,
        y: 68,
        name: "Danau",
        key: "guestbook",
        text: "Kirim ucapan dan doa",
      },
      {
        x: 48,
        y: 15,
        name: "Galeri",
        key: "gallery",
        text: "Lihat foto dan video",
      },
    ] as const
  ).map((s,i) => {
    if (isometric) return s;
    // Keep the generic garden's pre-existing landmarks.
    const [x,y] = [[22,37],[77,35],[51,66],[18,74],[80,75],[51,17]][i];
    return {...s,x,y};
  }).filter((s) => s.text && sections.includes(s.key));
  const active = spots.find((s) => Math.hypot(x - s.x, y - s.y) < 5);
  return (
    <div className="mx-auto mb-6 max-w-md" data-testid="garden"
      onKeyDown={(e) => {
        if (Object.hasOwn(vectors,e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
          e.preventDefault(); movement.begin(e.key as Direction);
        }
      }}
      onKeyUp={(e) => {
        if (Object.hasOwn(vectors,e.key)) { e.preventDefault(); movement.end(e.key as Direction); }
      }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) movement.stop(); }}
    >
      <h2 className="font-heading text-2xl">
        {c.theme.worldTitle ?? "Taman Senja"}
      </h2>
      <p className="my-3 text-sm">
        Tekan dan tahan panah untuk berjalan, atau ketuk jalur. Ketuk lokasi untuk membuka informasi.
        Semua bagian juga tersedia di menu.
      </p>
      <div
        tabIndex={0}
        aria-label="Peta taman"
        className="relative aspect-square overflow-hidden rounded-[2rem] bg-[#b6ca97]"
        onClick={(e) => {
          const r = (plane.current ?? e.currentTarget).getBoundingClientRect();
          movement.tap([(e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height]);
        }}
      >
        <div
          ref={plane}
          data-testid="garden-camera"
          className="absolute origin-top-left world-camera"
          style={{
            width: scale * 100 + "%",
            height: scale * 100 + "%",
            transform:
              "translate(" +
              cameraOffset(x,scale) +
              "%, " +
              cameraOffset(y,scale) +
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
                open(s.key);
              }}
            >
              {s.name}
            </button>
          ))}
          <svg
            aria-hidden="true"
            viewBox="0 0 32 42"
            className="world-avatar pointer-events-none absolute w-8"
            data-moving={movement.moving}
            data-facing={movement.facing}
            data-x={x.toFixed(3)} data-y={y.toFixed(3)}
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
              movement.stop(); setOverview((v) => !v);
            }}
            className="absolute right-2 top-2 rounded-full bg-white/90 px-3 py-2 text-xs text-[#243d30]"
          >
            {overview ? "Ikuti karakter" : "Peta penuh"}
          </button>
        )}
      </div>
      <div className="my-3 flex justify-center gap-2">
        {directions.map(([key, label, name]) => (
          <button
            key={key}
            aria-label={key}
            title={name}
            className="size-12 rounded-full border touch-none select-none"
            onPointerDown={(e) => {
              if(e.button!==0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              movement.begin(key);
            }}
            onPointerUp={() => movement.end(key)}
            onPointerCancel={() => movement.end(key)}
            onLostPointerCapture={() => movement.end(key)}
            onClick={(e) => { if(e.detail===0) movement.step(key); }}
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
          onClick={() => open(active.key)}
        >
          Buka {active.name}
        </button>
      )}
    </div>
  );
}
