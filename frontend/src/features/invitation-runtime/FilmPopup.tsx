import { useLayoutEffect, useRef, type ReactNode } from "react";
import { openFilmPopup, openers } from "./filmPopupState";
import { destinations, type Destination } from "./sections";
import { X } from "lucide-react-upstream";

/** A single destination body remains mounted across open and close. */
export function FilmPopup({ destination, children, reading = false }: { destination: Destination; children: ReactNode; reading?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = destinations[destination];
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reading) {
      if (node.open) node.close();
      openers.delete(node);
      // Nonmodal inline reading must not steal focus or jump to each section.
      node.setAttribute("open", "");
    } else if (node.open) node.close();
  }, [reading]);
  return (
    <>
      {!reading && <button
        type="button"
        className="cine-popup-trigger"
        aria-haspopup="dialog"
        onClick={(e) => {
          if (ref.current) openFilmPopup(ref.current, e.currentTarget);
        }}
      >
        Buka {title.toLocaleLowerCase("id-ID")}
      </button>}
      <dialog
        ref={ref}
        className="cine-popup"
        data-film-popup={destination}
        data-inline={reading}
        onCancel={e => { if (reading) e.preventDefault(); }}
        aria-label={title}
        onClose={(e) => {
          const opener = openers.get(e.currentTarget);
          openers.delete(e.currentTarget);
          if (opener?.isConnected) opener.focus({ preventScroll: true });
        }}
      >
        {!reading && <div className="cine-popup-bar">
          <button type="button" className="cine-popup-close" aria-label="Tutup popup"
            autoFocus onClick={() => ref.current?.close()}>
            <X size={20} />
          </button>
        </div>}
        <div className="cine-copy">{children}</div>
      </dialog>
    </>
  );
}
