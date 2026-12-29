import qr from "qrcode-generator";
import { useRef, useState } from "react";
import { Ticket, X } from "lucide-react-upstream";

export default function GuestPass({
  seats,
  token,
  guestName,
  compact = false,
  embedded = false,
}: {
  seats: number;
  token: string;
  guestName?: string;
  compact?: boolean;
  embedded?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [visible, setVisible] = useState(false);
  if (!Number.isSafeInteger(seats) || seats < 1) return null;
  // QR stays on the device and is only rendered after an authorized pass was resolved.
  function open() {
    dialog.current?.showModal();
    setVisible(true);
  }
  let url = "";
  if (visible || embedded) {
    const code = qr(0, "M");
    code.addData(token);
    code.make();
    url = code.createDataURL(7, 28);
  }
  const card = (
          <div className="text-center">
            <div className="flex justify-between items-center">
              <p className="text-xs font-medium tracking-widest">
                RYNEINVITE · GUEST PASS
              </p>
              {!embedded && <button
                type="button"
                className="grid size-11 place-items-center"
                aria-label="Tutup QR"
                onClick={() => dialog.current?.close()}
              >
                <X size={20} />
              </button>}
            </div>
            <h2 className="mt-4 font-heading text-3xl">QR kehadiran Anda</h2>
            {guestName && <p className="mt-3 font-medium">{guestName}</p>}
            <p className="my-2 text-sm">
              Berlaku untuk {seats} orang. Tunjukkan saat tiba.
            </p>
            <img
              alt="QR kehadiran"
              className="mx-auto my-4 max-w-full bg-white p-2"
              src={url}
            />
            <a
              className="inline-flex min-h-11 items-center rounded-full bg-[#193242] px-5 text-[#fffaf0]"
              href={url}
              download="QR-tamu.gif"
            >
              Simpan QR
            </a>
          </div>
  );
  if (embedded) return <div className="p-6" data-testid="guest-pass-embedded">{card}</div>;
  return (
    <>
      <button
        type="button"
        data-testid="guest-pass-open"
        onClick={open}
        aria-label="Buka QR kehadiran"
        className={
          (compact ? "absolute" : "fixed") +
          " bottom-4 left-4 z-40 flex min-h-11 items-center gap-2 rounded-full bg-[#fff7e8] px-4 py-2 text-sm font-semibold text-[#142e3b] shadow-lg"
        }
      >
        <Ticket size={17} /> QR Kehadiran
      </button>
      <dialog
        ref={dialog}
        onClose={() => setVisible(false)}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border-0 bg-[#fffaf0] p-6 text-[#193242] shadow-xl backdrop:bg-black/65"
        aria-label="Kartu kehadiran"
      >
        {visible && (
          card
        )}
      </dialog>
    </>
  );
}
