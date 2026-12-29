import { lazy, Suspense, useRef, useState, type ReactNode } from "react";
import type { InvitationContent } from "@/types";
import InfinityGame from "./InfinityGame";
import { destinations, type Destination } from "./sections";

const Island = lazy(() => import("./Island"));
const Garden = lazy(() => import("./Garden"));
const Keepsake = lazy(() => import("./Keepsake"));

type Props = {
  content: InvitationContent;
  sections: Destination[];
  renderSection: (key: Destination) => ReactNode;
  guestPass?: ReactNode;
};

export default function Game(props: Props) {
  return props.content.theme.master === "infinity" ? <InfinityGame {...props}/> : <LegacyGame {...props}/>;
}
function LegacyGame({ content, sections, renderSection }: Props) {
  const [direct, setDirect] = useState(false);
  const [selected, setSelected] = useState<Destination>(
    content.theme.start ?? "schedule",
  );
  const panel = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const current = sections.includes(selected)
    ? selected
    : sections.includes("schedule")
      ? "schedule"
      : sections[0];
  const explore = content.theme.master === "infinity";
  function visit(key: Destination) {
    setSelected(key);
    requestAnimationFrame(() => panel.current?.focus());
  }
  return (
    <div
      data-testid="game-world"
      className="pb-14"
      style={{ background: "var(--inv-soft)" }}
    >
      <div
        ref={map}
        tabIndex={-1}
        className="mx-auto max-w-lg px-4 pt-5 text-center focus:outline-none"
      >
        <button
          type="button"
          className="min-h-11 px-4 text-sm underline underline-offset-4"
          onClick={() => setDirect(!direct)}
        >
          {direct ? "Kembali ke permainan" : "Lewati interaksi"}
        </button>
        {!direct && (
          <>
            <Suspense
              fallback={<p role="status">Pilih informasi acara di bawah.</p>}
            >
              {explore ? (
                <Garden content={content} sections={sections} visit={visit} />
              ) : (
                <Island content={content} sections={sections} visit={visit} />
              )}
            </Suspense>
            <nav
              aria-label="Informasi undangan"
              className="mt-4 flex flex-wrap justify-center gap-2"
            >
              {sections.map((key) => (
                <button
                  type="button"
                  key={key}
                  data-testid={"visit-" + key}
                  className="min-h-11 rounded-full border border-current/30 px-3 text-sm aria-pressed:font-semibold aria-pressed:underline"
                  style={
                    current === key
                      ? { background: "var(--inv-bg)" }
                      : undefined
                  }
                  aria-pressed={current === key}
                  onClick={() => visit(key)}
                >
                  {destinations[key]}
                </button>
              ))}
            </nav>
          </>
        )}
      </div>
      <div
        tabIndex={-1}
        ref={panel}
        role="region"
        aria-label={direct || !current ? "Isi undangan" : destinations[current]}
        className={
          direct
            ? "focus:outline-none"
            : "mx-auto mt-5 max-w-xl overflow-hidden rounded-3xl border border-current/15 shadow-sm focus:outline-none"
        }
        style={{ background: "var(--inv-bg)" }}
      >
        {sections.map((key) => {
          const visible = direct || current === key;
          // Keep both forms mounted when switching destinations or skipping play.
          return (
            <div key={key} hidden={!visible}>
              {(visible || key === "rsvp" || key === "guestbook") &&
                renderSection(key)}
            </div>
          );
        })}
        {!direct && (
          <button
            className="mx-auto block min-h-11 p-3 text-sm underline"
            onClick={() => map.current?.focus()}
          >
            Kembali ke {explore ? "taman" : "peta"}
          </button>
        )}
      </div>
      {!direct && explore && content.theme.scene !== "little" && (
        <div className="px-4 text-center">
          <Suspense fallback={null}>
            <Keepsake content={content} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
