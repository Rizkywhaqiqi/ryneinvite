import { useRef, type ReactNode } from "react";
import { openFilmPopup, openers } from "./filmPopupState";
import { destinations, type Destination } from "./sections";
import { X } from "lucide-react-upstream";

/** A single destination body remains mounted across open and close. */
export function FilmPopup({ destination, children }: { destination: Destination; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = destinations[destination];
  return (
    <>
      <button
        type="button"
        className="cine-popup-trigger"
        aria-haspopup="dialog"
        onClick={(e) => {
          if (ref.current) openFilmPopup(ref.current, e.currentTarget);
        }}
      >
        Buka {title.toLocaleLowerCase("id-ID")}
      </button>
      <dialog
        ref={ref}
        className="cine-popup"
        data-film-popup={destination}
        aria-label={title}
        onClose={(e) => {
          const opener = openers.get(e.currentTarget);
          openers.delete(e.currentTarget);
          if (opener?.isConnected) opener.focus({ preventScroll: true });
        }}
      >
        <div className="cine-popup-bar">
          <button type="button" className="cine-popup-close" aria-label="Tutup popup"
            autoFocus onClick={() => ref.current?.close()}>
            <X size={20} />
          </button>
        </div>
        <div className="cine-copy">{children}</div>
      </dialog>
    </>
  );
}
