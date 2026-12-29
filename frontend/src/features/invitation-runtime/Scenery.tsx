import type { CSSProperties, ReactNode } from "react";
import type { InvitationContent } from "@/types";
import { artwork } from "../studio/manifest";
import { backdrop, emptyLayer, type Layer } from "../studio/models";
import { CinematicScene } from "./CinematicScene";
import { MotionLayer } from "./MotionLayer";
import type { Destination } from "./sections";
import "./scenery.css";

type Content = InvitationContent;
function position(layer: Omit<Layer, "asset">) {
  return {
    transformOrigin: "50% " + layer.focus + "%",
    objectPosition: "50% " + layer.focus + "%",
    scale: String(layer.zoom / 100),
    filter: "blur(" + layer.blur + "px)",
  };
}
export function Surface({
  content: c,
  section,
  children,
  cinematic = false,
}: {
  cinematic?: boolean;
  content: Content;
  section: Destination;
  children: ReactNode;
}) {
  if (c.theme.cinema)
    return cinematic ? (
      children
    ) : (
      <CinematicScene content={c} slot={section}>
        {children}
      </CinematicScene>
    );
  const custom = c.backgrounds?.[section],
    theme = c.theme;
  const photo =
    custom?.source === "cover"
      ? c.cover.image || artwork(theme.asset)
      : custom && c.gallery[custom.source];
  const layer = photo ? custom : theme.layers?.[section];
  const url =
    photo ||
    artwork(theme.layers?.[section]?.asset) ||
    (theme.scene && backdrop(theme.scene));
  const hasMotion =
    theme.master === "essential" &&
    theme.motionTracks?.some((t) => t.slot === section);
  if (
    !layer ||
    !url ||
    (cinematic && !photo && !theme.layers?.[section]?.asset)
  )
    return hasMotion ? (
      <div className="ry-motion-section">
        {children}
        <MotionLayer content={c} slot={section} />
      </div>
    ) : (
      children
    );
  return (
    <div className="ry-surface" data-surface={section}>
      <img loading="lazy" alt="" src={url} style={position(layer)} />
      <span style={{ opacity: layer.glare / 100 }} />
      {children}
    </div>
  );
}
export function MapArt({ content: c }: { content: Content }) {
  const layer = c.theme.layers?.map ?? emptyLayer;
  if (!c.theme.scene) return null;
  return (
    <div className="ry-map-art" aria-hidden="true">
      <img
        alt=""
        style={position(layer)}
        src={artwork(layer.asset) || backdrop(c.theme.scene)}
      />
      <span style={{ opacity: layer.glare / 100 }} />
    </div>
  );
}
export function InvitationArt({
  content: c,
  guest,
  open,
}: {
  content: Content;
  guest?: string;
  open?: () => void;
}) {
  const t = c.theme,
    scene = t.scene!;
  const fallback = backdrop(scene),
    src = c.cover.image || artwork(t.asset) || fallback;
  const game = scene === "pixel" || scene === "little" || scene === "aurora-walk";
  const style = { "--ry-title": (t.titleScale ?? 100) / 100 } as CSSProperties;
  const picture = {
    ...emptyLayer,
    focus: t.focus ?? 50,
    blur: t.blur ?? 0,
    glare: t.glare ?? 0,
    zoom: t.zoom ?? 100,
  };
  const letter = (
    <div className="ry-letter">
      <p>{open ? "Undangan" : "Hari istimewa"}</p>
      <h1
        data-testid={!open || scene === "aurora-film" ? "inv-title" : undefined}
      >
        {c.cover.title}
      </h1>
      <div className="ry-line" aria-hidden="true">
        <i />
      </div>
      <p>{c.cover.subtitle}</p>
      {open && (
        <>
          <div className="ry-guest">
            {c.guestLabel}
            <strong data-testid="inv-guest-name">
              {guest || "Tamu Undangan"}
            </strong>
          </div>
          <button type="button" data-testid="inv-open-btn" onClick={open}>
            Buka Undangan
          </button>
        </>
      )}
    </div>
  );
  if (t.cinema)
    return (
      <div
        className={
          "ry-poster ry-cinematic " + (open ? "ry-closed" : "ry-inside")
        }
        style={style}
      >
        <CinematicScene content={c} slot={open ? "cover" : "header"}>
          {letter}
        </CinematicScene>
      </div>
    );
  return (
    <div
      className={
        "ry-poster " +
        (open ? "ry-closed" : "ry-inside") +
        (game ? " ry-game" : "") +
        (src === fallback ? "" : " ry-photo")
      }
      style={style}
    >
      <div aria-hidden="true" className="ry-plane">
        <img src={src} alt="" fetchPriority="high" style={position(picture)} />
        <span style={{ opacity: picture.glare / 100 }} />
      </div>
      {!game && scene !== "ivory" && (
        <div className="ry-lights" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 41) % 99) + "%",
                top: ((i * 27) % 96) + "%",
                animationDelay: -i * 0.73 + "s",
              }}
            />
          ))}
        </div>
      )}
      <MotionLayer content={c} slot={open ? "cover" : "header"} />
      {letter}
    </div>
  );
}
