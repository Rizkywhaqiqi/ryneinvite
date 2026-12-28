import { backdrop } from "../studio/models";
import { fmtDate, zone } from "./time";
import { useState } from "react";
import type { InvitationContent } from "@/types";
export default function Journey({ content }: { content: InvitationContent }) {
  const [index, next] = useState(0);
  const [skip, hide] = useState(false);
  if (skip) return null;
  if (content.theme.scene === "aurora") {
    const chapters = [
      ["Prolog", content.cover.title, content.cover.subtitle, 10],
      ...content.schedules.flatMap((s) => [
        [
          s.title || "Acara",
          fmtDate(s.date),
          s.startTime + " " + zone(s.timezone).label,
          54,
        ],
        ...(s.venueName || s.address
          ? [["Lokasi", s.venueName, s.address, 99]]
          : []),
      ]),
    ];
    const i = index % chapters.length;
    const [label, title, detail, y] = chapters[i];
    return (
      <section className="px-4 py-8 text-center" data-testid="aurora-story">
        <div className="relative mx-auto max-w-lg overflow-hidden rounded-t-[9rem] bg-[#0f1e36] text-white">
          <img
            className="h-64 w-full object-cover"
            style={{ objectPosition: "50% " + y + "%" }}
            alt=""
            src={backdrop("aurora")}
          />
          <div key={i} className="scene-title px-5 py-6" aria-live="polite">
            <p className="text-[11px] uppercase tracking-[.24em] text-teal-200">
              {label} · {i + 1}/{chapters.length}
            </p>
            <h2 className="mt-3 font-heading text-3xl">{title}</h2>
            <p className="mt-2 text-sm">{detail}</p>
          </div>
          <div className="flex justify-center gap-3 pb-6 text-sm">
            <button
              className="min-h-11 px-2 disabled:opacity-40"
              disabled={!i}
              onClick={() => next(i - 1)}
            >
              Kembali
            </button>
            <button
              className="min-h-11 rounded-full bg-teal-100 px-5 text-slate-900"
              onClick={() =>
                i + 1 === chapters.length ? hide(true) : next(i + 1)
              }
            >
              {i + 1 === chapters.length
                ? "Baca undangan"
                : "Adegan berikutnya"}
            </button>
          </div>
        </div>
        <button className="min-h-11 underline" onClick={() => hide(true)}>
          Lewati interaksi
        </button>
      </section>
    );
  }
  const scenes = [
    content.cover.title,
    content.schedules[0]?.title,
    content.schedules[0]?.venueName,
  ].filter(Boolean);
  const step = index % Math.max(1, scenes.length);
  return (
    <section
      className="relative overflow-hidden px-6 py-10 text-center"
      style={{ background: "var(--inv-soft)" }}
    >
      <div className="relative mx-auto max-w-md">
        <svg
          style={{
            transform:
              "translateX(" +
              (step - 1) * 3 +
              "%) scale(" +
              (1 + step * 0.035) +
              ")",
          }}
          className="travel w-full"
          viewBox="0 0 400 230"
          aria-hidden="true"
        >
          <rect
            x="30"
            width="340"
            height="230"
            rx="115"
            fill="var(--inv-accent)"
            opacity=".13"
          />
          <circle
            cx={120 + step * 76}
            cy={96 - step * 19}
            r="39"
            fill="var(--inv-accent)"
            className="motion-safe:transition-all motion-safe:duration-700"
          />
          <path
            d="M20 185Q117 71 224 156T380 131V222H20Z"
            fill="var(--inv-accent)"
            opacity=".55"
          />
          <path
            d="M0 170Q86 227 215 177T400 165V230H0Z"
            fill="var(--inv-fg)"
            opacity=".75"
          />
          {[50, 80, 310, 344].map((x, j) => (
            <g key={x} transform={`translate(${x} ${[170, 185, 155, 151][j]})`}>
              <path d="M0 0V-58" stroke="var(--inv-fg)" strokeWidth="3" />
              <ellipse cy="-59" rx="15" ry={26 + j * 4} fill="var(--inv-fg)" />
            </g>
          ))}
          <path d="M175 185L199 159L224 185V216H175Z" fill="var(--inv-bg)" />
          <path d="M165 189L199 151L233 189Z" fill="var(--inv-accent)" />
          <path d="M193 216V196Q199 187 205 196V216" fill="var(--inv-fg)" />
        </svg>
        <p
          key={step}
          className="scene-title mt-6 font-heading text-2xl"
          aria-live="polite"
        >
          {scenes[step]}
        </p>
        <button
          className="p-3 underline"
          onClick={() => next((step + 1) % Math.max(1, scenes.length))}
        >
          Adegan berikutnya · {step + 1}/{scenes.length}
        </button>
      </div>
      <button className="mt-4 p-2 text-sm underline" onClick={() => hide(true)}>
        Lewati interaksi
      </button>
    </section>
  );
}
