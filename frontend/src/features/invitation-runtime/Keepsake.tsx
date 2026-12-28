import { useState } from "react";
import type { InvitationContent } from "@/types";

export default function Keepsake({ content }: { content: InvitationContent }) {
  const [turn, rotate] = useState(0);
  const event = content.schedules[0];
  const sides = [
    content.cover.title,
    event?.title,
    event?.venueName,
    content.cover.subtitle,
  ];
  return (
    <div className="mx-auto max-w-sm">
      <div
        className="grid h-72 place-items-center"
        style={{ perspective: 850 }}
      >
        <div
          className="relative size-44 motion-safe:transition-transform motion-safe:duration-700"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(-14deg) rotateY(${-turn * 90 - 14}deg)`,
          }}
        >
          {[...sides, "", ""].map((label, i) => (
            <div
              key={i}
              className="absolute inset-0 grid place-items-center overflow-hidden border border-white/50 p-4 font-heading text-xl text-white"
              style={{
                transform:
                  (i < 4
                    ? `rotateY(${i * 90}deg)`
                    : `rotateX(${i === 4 ? 90 : -90}deg)`) +
                  " translateZ(88px)",
                background:
                  "linear-gradient(145deg,#fff3,#0007),var(--inv-accent)",
                filter: `brightness(${i === 4 ? 1.4 : i === turn % 4 ? 1 : 0.7})`,
              }}
            >
              <span className="line-clamp-4 break-words">{label || "R"}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {["Judul", "Acara", "Lokasi", "Pesan"].map((label, i) => (
          <button
            key={label}
            className="border px-3 py-2 text-sm aria-pressed:underline"
            aria-pressed={turn % 4 === i}
            onClick={() => rotate(turn + ((i - (turn % 4) + 4) % 4))}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
