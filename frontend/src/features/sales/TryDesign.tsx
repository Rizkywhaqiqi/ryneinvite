import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSession } from "@/hooks/useSession";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatIDR } from "@/lib/format";
import { packageByCode } from "@/features/packages/tiers";
import { record } from "./metrics";
import { linksFor, prepareTrial, type Trial } from "./selection";
import type { Template } from "@/types";

async function localPhoto(file: File) {
  if (
    file.size > 10000000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error("Pilih JPG, PNG atau WebP hingga 10 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 24000000)
      throw Error("Gunakan foto hingga 24 MP.");
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/webp", 0.74);
    if (!url.startsWith("data:image/webp;") || url.length > 530000)
      throw Error("Pilih foto berukuran lebih kecil.");
    return url;
  } finally {
    bitmap.close();
  }
}

export default function TryDesign({
  template: t,
  eventSlug,
  value,
  change,
}: {
  template: Template;
  eventSlug: string | null;
  value: Trial;
  change: (next: Trial) => void;
}) {
  const { event, start } = linksFor(t, eventSlug);
  const plan = packageByCode(t.tier);
  const couple = event.schemaId === "couple";
  const nav = useNavigate();
  const session = useSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [started, mark] = useState(false);
  const update = (patch: Partial<Trial>) => {
    if (!started) {
      record("try");
      mark(true);
    }
    change({ ...value, ...patch });
  };
  return (
    <form
      data-testid="trial-form"
      className="min-w-0 space-y-4 bg-ivory p-5 text-sm sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        try {
          prepareTrial(start, value);
          nav(start);
        } catch {
          setError("Ruang browser penuh. Hapus foto untuk mencoba lagi.");
        }
      }}
    >
      <div>
        <p className="label-caps">{event.name}</p>
        <h2 className="mt-2 font-heading text-2xl">Coba dengan nama Anda</h2>
        <p className="mt-2 text-xs leading-relaxed text-charcoal/70">
          Semua kolom opsional. Gunakan data fiktif untuk demo di browser ini.
        </p>
      </div>
      <fieldset disabled={busy} className="min-w-0 space-y-3">
        <label className="block">
          {couple ? "Nama pertama" : "Nama yang dirayakan"}
          <Input
            maxLength={48}
            className="mt-1 bg-white"
            data-testid="try-first"
            value={value.nameA}
            onChange={(e) => update({ nameA: e.target.value })}
            placeholder={
              couple ? "Dimas" : event.id === "cat-birthday" ? "Nara" : "Arka"
            }
          />
        </label>
        {couple && (
          <label className="block">
            Nama pasangan
            <Input
              maxLength={48}
              className="mt-1 bg-white"
              data-testid="try-second"
              value={value.nameB}
              onChange={(e) => update({ nameB: e.target.value })}
              placeholder="Anisa"
            />
          </label>
        )}
        <label className="block">
          Tanggal acara
          <Input
            className="mt-1 min-w-0 bg-white"
            data-testid="try-date"
            type="date"
            value={value.date}
            onChange={(e) => update({ date: e.target.value })}
          />
        </label>
        {!t.manifest?.asset && (
          <div>
            <label className="block">
              Foto sampul{" "}
              <span className="text-xs text-charcoal/65">· Maks. 10 MB</span>
              <input
                className="mt-2 block w-full text-xs file:mr-3 file:bg-sand-light file:px-3 file:py-2"
                type="file"
                data-testid="try-image"
                accept="image/jpeg,image/png,image/webp"
                onChange={async (e) => {
                  const f = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (!f) return;
                  setBusy(true);
                  setError("");
                  try {
                    update({ image: await localPhoto(f) });
                  } catch (err) {
                    setError(
                      err instanceof DOMException
                        ? "Foto tidak dapat dibaca."
                        : (err as Error).message,
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
            {value.image && (
              <button
                type="button"
                className="mt-2 underline"
                onClick={() => update({ image: "" })}
              >
                Hapus foto
              </button>
            )}
          </div>
        )}
      </fieldset>
      <div className="border-t pt-4">
        <div className="flex justify-between gap-2 font-semibold">
          <span>{plan.name}</span>
          <span>{formatIDR(plan.price)}</span>
        </div>
        <p className="mt-1 text-xs">
          {plan.photoLimit} foto ·{" "}
          {plan.qrLimit ? plan.qrLimit + " QR tamu" : "Tanpa QR check-in"} · 180
          hari sejak terbit
        </p>
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button
        className="h-11 w-full bg-charcoal text-ivory"
        disabled={busy}
        type="submit"
        data-testid="preview-use-btn"
      >
        {busy
          ? "Memproses foto…"
          : session
            ? "Lanjut buat undangan"
            : "Masuk untuk lanjut"}
      </Button>
      <p className="text-center text-xs text-charcoal/70">
        Simpan draf gratis. Bayar saat siap terbit.
      </p>
      <Link
        to={"/categories/" + event.slug}
        className="block text-center underline underline-offset-4"
      >
        Lihat desain lain
      </Link>
    </form>
  );
}
