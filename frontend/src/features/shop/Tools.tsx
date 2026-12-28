import { lazy, Suspense, useState } from "react";
import type { Invitation } from "@/types";
import { DAY, canAdd, qrCapacity, read, included, limit } from "./rules";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
const Checkin = lazy(() => import("./Checkin"));
export function Tools({ i }: { i: Invitation }) {
  const [message, report] = useState(""),
    [busy, set] = useState(false),
    [used, setUsed] = useState(
      () => Object.keys(read("passes:" + i.id, {})).length,
    ),
    [scan, show] = useState(location.search.includes("scan=1"));
  const days = i.expiresAt
    ? Math.ceil((Date.parse(i.expiresAt) - Date.now()) / DAY)
    : 180;
  async function exportFile(html: boolean) {
    set(true);
    try {
      await (await import("./memories")).download(i, html, report);
    } catch {
      report("Gagal membuat berkas. Periksa memori perangkat.");
    } finally {
      set(false);
    }
  }
  return (
    <div className="space-y-4 border-t py-4 text-sm">
      <p>
        {!i.expiresAt ? (
          i.paid ? (
            "Sudah dibayar · 180 hari dimulai saat terbit pertama"
          ) : (
            "Draf gratis · belum terbit"
          )
        ) : (
          <>
            Masa aktif · {days > 0 ? days + " hari tersisa" : "Berakhir"}{" "}
            {days <= 7 && days > 0 && "· Segera periksa masa aktif"}
          </>
        )}
      </p>
      <p>
        {i.terms?.name ?? "Draf"} · Galeri {i.content.gallery.length} / {limit(i)} foto · Penyimpanan demo
        terbatas di browser
      </p>
      <progress
        className="w-full accent-olive"
        value={i.content.gallery.length}
        max={limit(i)}
      />
      {i.revised && <p>Perubahan belum dipublikasikan.</p>}
      {i.paid && (
        <div className="flex flex-wrap gap-4">
          {canAdd(i) ? (
            <>
              <p className="w-full">
                QR tamu · {used} terbit dari {qrCapacity(i)} ·{" "}
                {qrCapacity(i) - used} tersisa. Satu QR bisa untuk satu
                keluarga. RSVP dan kunjungan tidak memakai kuota.
              </p>
              <Link
                className="underline"
                to={"/checkout?extras=1&invitation=" + i.id}
              >
                Tambah 100 QR · Rp15.000
              </Link>
            </>
          ) : (
            !included(i, "qr") && (
              <p>Naik ke Story untuk mencatat kedatangan dengan QR check-in. Tamu tetap bisa mengisi RSVP.</p>
            )
          )}
          {canAdd(i) && (
            <button className="underline" onClick={() => show(!scan)}>
              {scan ? "Tutup meja tamu" : "Check-in tamu"}
            </button>
          )}
        </div>
      )}
      {scan && canAdd(i) && (
        <Suspense fallback="Menyiapkan kamera…">
          <Checkin id={i.id} quota={qrCapacity(i)} onIssue={setUsed} />
        </Suspense>
      )}
      {i.paid && (
        <div className="space-y-3">
          <p>
            Salinan HTML ringkas berisi detail acara dan foto yang bisa diakses.
            Tidak termasuk musik atau formulir aktif.
          </p>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => exportFile(true)}
          >
            Unduh HTML
          </Button>
          {included(i, "archive") && (
            <>
              <p>
                Ryne Memories · ZIP pribadi termasuk HTML, foto, dua PDF, daftar
                tamu Excel dan kartu PNG. Jangan bagikan arsip berisi data tamu.
                Simpan salinan sebelum acara berakhir.
              </p>
              <Button disabled={busy} onClick={() => exportFile(false)}>
                Unduh Ryne Memories
              </Button>
            </>
          )}
          <p role="status">{message}</p>
        </div>
      )}
    </div>
  );
}
