import { useRef, useState } from "react";
import type { InvitationContent } from "@/types";

export default function Keepsake({ content }: { content: InvitationContent }) {
  const [turn, rotate] = useState(0);
  const current = ((turn % 4) + 4) % 4;
  const pointer = useRef<number | null>(null);
  const event =
    !content.sectionsOrder.includes("schedule") ||
    content.hiddenSections.includes("schedule")
      ? undefined
      : content.schedules[0];
  const sides = [
    content.cover.title,
    event?.title,
    event?.venueName,
    content.cover.subtitle,
  ];
  return (
    <div className="mx-auto max-w-sm">
      <div
        data-testid="keepsake-cube"
        className="grid h-72 touch-pan-y select-none place-items-center"
        onPointerDown={(e) => {
          pointer.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => {
          pointer.current = null;
        }}
        onPointerUp={(e) => {
          if (pointer.current === null) return;
          const distance = e.clientX - pointer.current;
          pointer.current = null;
          if (Math.abs(distance) > 32)
            rotate((v) => v + (distance < 0 ? 1 : -1));
        }}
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
                filter: `brightness(${i === 4 ? 1.4 : i === current ? 1 : 0.7})`,
              }}
            >
              <span className="line-clamp-4 break-words">{label || "R"}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="mb-3 text-sm">
        Geser kubus atau pilih sisi untuk melihat detail.
      </p>
      <p className="mb-3 font-heading text-lg" aria-live="polite">
        {sides[current] || "Belum diisi"}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {["Judul", "Acara", "Lokasi", "Pesan"].map((label, i) => (
          <button
            key={label}
            className="border px-3 py-2 text-sm aria-pressed:underline"
            aria-pressed={current === i}
            onClick={() => rotate(turn + ((i - current + 5) % 4) - 1)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
