import { lazy, Suspense, useState } from "react";
import type { InvitationContent } from "@/types";
const Keepsake = lazy(() => import("./Keepsake"));

export default function Journey({ content }: { content: InvitationContent }) {
  const [step, next] = useState(0);
  const [found, mark] = useState<number[]>([]);
  const [skip, hide] = useState(false);
  const master = content.theme.master;
  if (skip || !master || master === "essential" || master === "alive")
    return null;
  const scenes = [
    content.cover.title,
    content.schedules[0]?.title,
    content.schedules[0]?.venueName,
  ].filter(Boolean);
  return (
    <section
      className="relative overflow-hidden px-6 py-10 text-center"
      style={{ background: "var(--inv-soft)" }}
    >
      {master === "infinity" ? (
        <Suspense fallback={<p>{content.cover.title}</p>}>
          <Keepsake content={content} />
        </Suspense>
      ) : (
        <div className="relative mx-auto max-w-md">
          <svg className="w-full" viewBox="0 0 400 230" aria-hidden="true">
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
              <g
                key={x}
                transform={`translate(${x} ${[170, 185, 155, 151][j]})`}
              >
                <path d="M0 0V-58" stroke="var(--inv-fg)" strokeWidth="3" />
                <ellipse
                  cy="-59"
                  rx="15"
                  ry={26 + j * 4}
                  fill="var(--inv-fg)"
                />
              </g>
            ))}
            <path d="M175 185L199 159L224 185V216H175Z" fill="var(--inv-bg)" />
            <path d="M165 189L199 151L233 189Z" fill="var(--inv-accent)" />
            <path d="M193 216V196Q199 187 205 196V216" fill="var(--inv-fg)" />
          </svg>
          {master === "story" ? (
            <>
              <p className="mt-6 font-heading text-2xl" aria-live="polite">
                {scenes[step]}
              </p>
              <button
                className="p-3 underline"
                onClick={() => next((step + 1) % scenes.length)}
              >
                Adegan berikutnya · {step + 1}/{scenes.length}
              </button>
            </>
          ) : (
            <>
              {[22, 48, 74].map((x, i) => (
                <button
                  key={i}
                  aria-label={"Bintang " + (i + 1)}
                  disabled={found.includes(i)}
                  onClick={() => mark([...found, i])}
                  className="absolute grid size-11 place-items-center rounded-full bg-white text-3xl text-amber-700 shadow disabled:opacity-20"
                  style={{ top: [32, 5, 23][i] + "%", left: x + "%" }}
                >
                  ✦
                </button>
              ))}
              <p className="mt-6 font-heading text-xl" aria-live="polite">
                {found.length === 3
                  ? content.opening.greeting
                  : "Temukan tiga bintang · " + found.length + "/3"}
              </p>
            </>
          )}
        </div>
      )}
      <button className="mt-4 p-2 text-sm underline" onClick={() => hide(true)}>
        Lewati interaksi
      </button>
    </section>
  );
}
