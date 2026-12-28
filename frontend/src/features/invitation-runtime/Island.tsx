import { MapArt } from "./Scenery";
import { useState } from "react";
import { artwork } from "../studio/manifest";
import { Star } from "lucide-react-upstream";
import type { InvitationContent } from "@/types";
import { destinations, type Destination } from "./sections";

export default function Island({
  content,
  sections,
  visit,
}: {
  content: InvitationContent;
  sections: Destination[];
  visit: (key: Destination) => void;
}) {
  const [found, setFound] = useState<number[]>([]);
  const order: Destination[] = [
    "schedule",
    "rsvp",
    "gallery",
    "guestbook",
    "opening",
    ...sections,
  ];
  const stops = [...new Set(order)]
    .filter((key) => sections.includes(key))
    .slice(0, 3);
  return (
    <>
      <h2 className="mb-2 font-heading text-2xl">
        {content.theme.worldTitle ?? "Peta bintang"}
      </h2>
      <p className="mb-4 text-sm">
        Ketuk bintang untuk membuka bagian undangan.
      </p>
      <div
        className={
          content.theme.scene
            ? "relative isolate aspect-square overflow-hidden rounded-xl text-white"
            : "relative isolate aspect-[5/4] min-h-60 overflow-hidden rounded-t-full bg-[#35213c] text-white"
        }
      >
        {content.theme.scene ? (
          <MapArt content={content} />
        ) : (
          <img
            alt=""
            className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70"
            src={
              content.cover.image ||
              artwork(content.theme.asset) ||
              (content.organizer.mode === "couple"
                ? "/covers/telaga.svg"
                : "/covers/angkasa.svg")
            }
          />
        )}
        <svg
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d="M23 57 L50 24 L77 57"
            fill="none"
            stroke="white"
            strokeDasharray="2 2"
            strokeWidth=".5"
          />
        </svg>
        {stops.map((key, i) => (
          <button
            key={key}
            type="button"
            aria-label={"Bintang " + (i + 1) + " · " + destinations[key]}
            className="absolute flex -translate-x-1/2 flex-col items-center gap-1 text-xs"
            style={{
              left: [23, 50, 77][i] + "%",
              top: (i === 1 ? 14 : 47) + "%",
            }}
            onClick={() => {
              if (!found.includes(i)) setFound([...found, i]);
              visit(key);
            }}
          >
            <span className="grid size-11 place-items-center rounded-full bg-white text-amber-700 shadow">
              <Star fill={found.includes(i) ? "currentColor" : "none"} />
            </span>
            <span className="max-w-24 rounded-xl bg-black/70 px-2 py-1">
              {destinations[key]}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm" aria-live="polite">
        {found.length === stops.length
          ? content.opening.greeting || "Sampai jumpa di acara kami!"
          : "Bintang ditemukan · " + found.length + "/" + stops.length}
      </p>
      {found.length > 0 && found.length === stops.length && (
        <button className="min-h-11 underline" onClick={() => setFound([])}>
          Main lagi
        </button>
      )}
    </>
  );
}
