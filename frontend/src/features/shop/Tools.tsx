import { lazy, Suspense, useState } from "react";
import type { Invitation } from "@/types";
import { DAY, included, limit, planFor } from "./rules";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
const Checkin = lazy(() => import("./Checkin"));
export function Tools({ i }: { i: Invitation }) {
  const [message, report] = useState(""),
    [busy, set] = useState(false),
    [scan, show] = useState(location.search.includes("scan=1"));
  const days = Math.ceil(
    ((i.expiresAt
      ? Date.parse(i.expiresAt)
      : Date.parse(i.createdAt) + 14 * DAY) -
      Date.now()) /
      DAY,
  );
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
        {i.paid ? "Masa aktif" : "Draf gratis"} ·{" "}
        {days > 0 ? days + " hari tersisa" : "Berakhir"}{" "}
        {days <= 7 && days > 0 && "· Segera periksa masa aktif"}
      </p>
      <p>
        Galeri {i.content.gallery.length} / {limit(i)} foto · Kuota{" "}
        {planFor(i).storageMb} MB (simulasi)
      </p>
      <progress
        className="w-full accent-olive"
        value={i.content.gallery.length}
        max={limit(i)}
      />
      {i.revised && <p>Perubahan belum dipublikasikan.</p>}
      {i.paid && (
        <div className="flex flex-wrap gap-4">
          <Link
            className="underline"
            to={"/checkout?extras=1&invitation=" + i.id}
          >
            Tambah fitur atau perpanjang
          </Link>
          {included(i, "qr") && (
            <button className="underline" onClick={() => show(!scan)}>
              {scan ? "Tutup meja tamu" : "Check-in tamu"}
            </button>
          )}
        </div>
      )}
      {scan && (
        <Suspense fallback="Menyiapkan kamera…">
          <Checkin id={i.id} />
        </Suspense>
      )}
      {i.paid && days > -30 && (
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
                Tersedia sampai 30 hari setelah berakhir.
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
