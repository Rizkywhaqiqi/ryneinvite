import { familyFor } from "./manifest";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CATEGORIES, PACKAGES } from "@/config/site";
import { studioService } from "@/services/studio";
import { demoContentFor } from "@/features/invitation-runtime/demo";
import InvitationRenderer from "@/features/invitation-runtime/InvitationRenderer";
import {
  artwork,
  upload,
  validate,
  variation,
  type Manifest,
} from "./manifest";

const field = "block w-full rounded border bg-background p-2 mt-1";
const button = "rounded border px-3 py-2 hover:bg-muted";
export default function Studio() {
  const qc = useQueryClient();
  const [m, set] = useState<Manifest>(studioService.draft);
  const [width, resize] = useState(360);
  const [message, say] = useState("");
  const [review, preview] = useState<Manifest>();
  const [family, select] = useState("");
  const { data: versions = [] } = useQuery({
    queryKey: ["studio", "versions"],
    queryFn: studioService.versions,
  });
  const assets = studioService.assets();
  function change(patch: Partial<Manifest>) {
    const master = patch.master ?? m.master;
    const family = familyFor(master);
    const next: Manifest = {
      ...m,
      ...patch,
      master,
      family,
      schema: family === "game" ? 3 : 2,
    };
    if (family === "game") {
      const reset = patch.master !== undefined;
      next.worldTitle =
        patch.worldTitle ??
        (!reset ? m.worldTitle : undefined) ??
        (master === "infinity" ? "Taman Senja" : "Peta bintang");
      next.start = patch.start ?? (!reset ? m.start : undefined) ?? "schedule";
    } else {
      delete next.worldTitle;
      delete next.start;
    }
    set(next);
    preview(undefined);
    say("");
  }
  async function perform(fn: () => void | Promise<void>) {
    try {
      await fn();
    } catch (err) {
      say(
        err instanceof Error
          ? err.message
          : "Periksa berkas atau ruang browser.",
      );
    }
  }
  async function publish() {
    if (!review) return;
    const next = await studioService.publish(review, family);
    select(next.series!);
    preview(undefined);
    void qc.invalidateQueries();
    say("Versi " + next.version + " terbit di katalog demo.");
  }
  return (
    <details className="my-6 rounded-xl border bg-card p-5 text-sm">
      <summary className="cursor-pointer font-heading text-xl">
        Template Studio
      </summary>
      <p className="my-4">
        Buat variasi dari master, tinjau dengan data contoh, lalu terbitkan di
        browser ini. Gunakan aset berlisensi milik Anda.
      </p>
      <div className="grid gap-6 xl:grid-cols-[20rem_1fr]">
        <div className="space-y-3">
          <label className="block">
            Nama desain
            <input
              className={field}
              value={m.name}
              onChange={(e) => change({ name: e.target.value })}
            />
          </label>
          <label className="block">
            Master ·{" "}
            {familyFor(m.master) === "game"
              ? "Permainan"
              : "Undangan sinematik"}
            <select
              className={field}
              value={m.master}
              onChange={(e) =>
                change({ master: e.target.value as Manifest["master"] })
              }
            >
              {PACKAGES.map((p) => (
                <option value={p.code} key={p.code}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            Kategori
            <select
              className={field}
              value={m.category}
              onChange={(e) => change({ category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-3">
            <label>
              Palet
              <select
                className={field}
                value={m.palette}
                onChange={(e) =>
                  change({ palette: e.target.value as Manifest["palette"] })
                }
              >
                {["sage", "royal", "editorial"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Aksen
              <input
                type="color"
                className="mt-2 block"
                value={m.accent}
                onChange={(e) => change({ accent: e.target.value })}
              />
            </label>
            <label>
              Gerak
              <select
                className={field}
                value={m.motion}
                onChange={(e) =>
                  change({ motion: e.target.value as Manifest["motion"] })
                }
              >
                <option value="full">Penuh</option>
                <option value="soft">Lembut</option>
              </select>
            </label>
          </div>
          {familyFor(m.master) === "game" && (
            <fieldset className="space-y-2 rounded-lg border p-3">
              <legend className="px-1 font-medium">Permainan</legend>
              <label className="block">
                Nama dunia
                <input
                  className={field}
                  maxLength={40}
                  value={
                    m.worldTitle ??
                    (m.master === "infinity" ? "Taman Senja" : "Peta bintang")
                  }
                  onChange={(e) => change({ worldTitle: e.target.value })}
                />
              </label>
              <label className="block">
                Bagian awal
                <select
                  className={field}
                  value={m.start ?? "schedule"}
                  onChange={(e) =>
                    change({ start: e.target.value as Manifest["start"] })
                  }
                >
                  <option value="schedule">Jadwal dan lokasi</option>
                  <option value="opening">Sambutan</option>
                  <option value="gallery">Galeri</option>
                  <option value="rsvp">Konfirmasi kehadiran</option>
                </select>
              </label>
              <p className="text-xs">
                Jika bagian ini kosong atau disembunyikan, tamu akan melihat
                jadwal atau bagian aktif pertama.
              </p>
            </fieldset>
          )}
          <label className="block">
            Aset sampul · JPG, PNG, WebP hingga 2 MB
            <input
              type="file"
              className={field}
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f)
                  void perform(async () => change({ asset: await upload(f) }));
              }}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => change({ asset: "" })}>
              Foto bawaan
            </button>
            {assets.map((id) => (
              <button
                key={id}
                aria-pressed={m.asset === id}
                className="aria-pressed:ring-2"
                onClick={() => change({ asset: id })}
              >
                <img
                  src={artwork(id)!}
                  className="size-12 object-cover"
                  alt={"Aset " + id.slice(0, 6)}
                />
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className={button}
              onClick={() =>
                perform(() => {
                  studioService.saveDraft(m);
                  say("Draf tersimpan.");
                })
              }
            >
              Simpan draf
            </button>
            <button
              className={button}
              onClick={() =>
                perform(() => {
                  preview(validate(m));
                  say("Valid. Periksa tampilan sebelum terbit.");
                })
              }
            >
              Validasi & tinjau
            </button>
            <button
              className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-40"
              disabled={!review}
              onClick={() => perform(publish)}
            >
              {family ? "Terbitkan versi baru" : "Terbitkan desain"}
            </button>
            {family && (
              <button
                className={button}
                onClick={() => {
                  select("");
                  change({ name: m.name + " II" });
                }}
              >
                Duplikasi
              </button>
            )}
          </div>
          <p role="status">{message}</p>
        </div>
        <div className="min-w-0 rounded-xl bg-muted p-3">
          <div className="mb-3 flex justify-center gap-2">
            {[360, 768, 1200].map((w) => (
              <button
                className={button + " aria-pressed:underline"}
                key={w}
                aria-pressed={width === w}
                onClick={() => resize(w)}
              >
                {w} px
              </button>
            ))}
          </div>
          <div className="overflow-auto">
            {review ? (
              <div
                className="mx-auto h-[560px] overflow-auto"
                style={{ width }}
              >
                <InvitationRenderer
                  content={demoContentFor(variation(review, 0))}
                  mode="preview"
                  skipCover
                />
              </div>
            ) : (
              <p className="p-8 text-center">
                Validasi untuk membuka pratinjau.
              </p>
            )}
          </div>
        </div>
      </div>
      <details className="my-5">
        <summary className="cursor-pointer">
          Panduan pengembang · manifest JSON
        </summary>
        <p className="my-3">
          Master mengatur interaksi dan paket minimum. Palet, aksen, gerak dan
          sampul dapat diubah. JSON hanya berisi konfigurasi. Unggah aset yang
          sama dahulu di perangkat lain. HTML dan skrip tidak didukung.
        </p>
        <pre className="overflow-x-auto bg-muted p-3">
          {JSON.stringify(m, null, 2)}
        </pre>
        <a
          className="my-3 inline-block underline"
          download="ryne-template.json"
          href={
            "data:application/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify(m))
          }
        >
          Ekspor konfigurasi
        </a>
        <label className="block">
          Impor JSON
          <input
            className={field}
            type="file"
            accept=".json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f)
                void perform(async () => {
                  preview(undefined);
                  if (f.size > 4096) throw Error("Manifest maksimal 4 KB.");
                  const valid = validate(JSON.parse(await f.text()));
                  select("");
                  change(valid);
                });
            }}
          />
        </label>
      </details>
      <h3 className="font-medium">Riwayat versi</h3>
      {versions.map((t) => (
        <div
          className="flex flex-wrap items-center gap-3 border-t py-2"
          key={t.id}
        >
          <span>
            {t.name} · v{t.version} ·{" "}
            {t.status === "published" ? "Terbit" : "Arsip"}
          </span>
          <button
            className={button}
            onClick={() => {
              select(t.series!);
              change(t.manifest!);
            }}
          >
            Muat versi
          </button>
          {t.status === "published" && (
            <button
              className={button}
              onClick={() =>
                perform(async () => {
                  await studioService.archive(t.id);
                  void qc.invalidateQueries();
                  say("Desain disembunyikan.");
                })
              }
            >
              Sembunyikan
            </button>
          )}
        </div>
      ))}
    </details>
  );
}
