import { familyFor } from "./manifest";
import {recovered,type Session} from "./cinemaRecovery";
import {supportsCinema} from "./cinema";
import { lazy,Suspense,useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CATEGORIES, PACKAGES } from "@/config/site";
import { studioService } from "@/services/studio";
import { Preview } from "./Preview";
import { flagships } from "./flagships";
import { signature, masterArt, filmArt } from "./signature";
import { AssetRecipes } from "./AssetRecipes";
import { slots, emptyLayer, type Layers, type Layer } from "./models";
import { MotionEditor } from "./MotionEditor";
import { LayerControls } from "./LayerControls";
import { TIER_LABEL } from "../packages/tiers";
import { importPack, exportPack } from "./pack";
import { artwork, upload, validate, type Manifest } from "./manifest";
import {
  checkRatio,
  webpSize,
  promptFor,
  sceneSlots,
  type SceneAssets,
} from "./assetSpec";

const CinematicStudio=lazy(()=>import("./CinematicStudio"));
const field = "block w-full rounded border bg-background p-2 mt-1";
const button = "rounded border px-3 py-2 hover:bg-muted";
export default function Studio() {
  const [workspace,enter]=useState(false);
  const [sessions,setSessions]=useState(recovered);
  const [resume,setResume]=useState<Session>();
  const qc = useQueryClient();
  const [m, set] = useState<Manifest>(studioService.draft);
  const [width, resize] = useState(360);
  const [message, say] = useState("");
  const [review, preview] = useState<Manifest>();
  const [family, select] = useState(studioService.series);
  const [slot, setSlot] = useState<keyof Layers>("cover");
  const [drafts, refresh] = useState(studioService.drafts);
  const [busy, wait] = useState(false);
  const [cover, showCover] = useState(false);
  const notice = useRef<HTMLParagraphElement>(null);
  const [sample, setSample] = useState("");
  const [guest, setGuest] = useState("");
  const [open, setOpen] = useState(false);
  const [undo, remember] = useState<{ m: Manifest; family: string }[]>([]);
  const [redo, forward] = useState<typeof undo>([]);
  const layer = m.layers?.[slot] ?? emptyLayer;
  const v4 = m.schema >= 4;
  const [assetTheme, setAssetTheme] = useState("");
  const [prompt, setPrompt] = useState("");
  const fixedMap = m.schema === 5 && m.scene === "little" && slot === "map";
  const selected = slot === "cover" ? m.asset : layer.asset;
  let live: Manifest | undefined;
  let problem = "";
  try {
    live = validate(m);
  } catch (e) {
    problem = (e as Error).message;
  }
  function load(next: Manifest, series = "", history = true) {
    if (history) {
      remember([...undo.slice(-39), { m, family }]);
      forward([]);
    }
    set(next);
    setPrompt("");
    select(series);
    preview(undefined);
    say("");
    setSlot("cover");
    showCover(false);
  }
  function editLayer(patch: Partial<Layer>) {
    const layers = { ...m.layers, [slot]: { ...layer, ...patch } };
    change({ layers });
  }
  function setImage(asset: string) {
    if (fixedMap) {
      if (asset) checkRatio("map", ...webpSize(artwork(asset)!));
      editLayer({ ...emptyLayer, asset });
    } else if (slot === "cover") change({ asset });
    else editLayer({ asset });
  }
  async function download() {
    const zip = await exportPack(m);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(zip);
    a.download = m.name.trim().replaceAll(" ", "-") + ".zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function receive(f: File) {
    preview(undefined);
    void perform(async () => {
      const data = await importPack(f);
      load(data);
      say("Impor berhasil. Tinjau sebelum terbit.");
    });
  }
  const { data: versions = [] } = useQuery({
    queryKey: ["studio", "versions"],
    queryFn: studioService.versions,
  });
  const assets = studioService.assets();
  function change(patch: Partial<Manifest>) {
    const master = patch.master ?? m.master;
    if (v4 && patch.master) {
      const model = flagships.find((x) => x.master === master)!;
      load(
        { ...structuredClone(model), name: m.name, category: m.category, asset: m.asset },
      );
      return;
    }
    const kind = familyFor(master, m.scene);
    const next: Manifest = {
      ...m,
      ...patch,
      master,
      family: kind,
      schema: v4 ? m.schema : kind === "game" ? 3 : 2,
    };
    if (kind === "game") {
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
    remember([...undo.slice(-39), { m, family }]);
    forward([]);
    set(next);
    setPrompt("");
    preview(undefined);
    say("");
  }
  async function perform(fn: () => void | Promise<void>) {
    if (busy) return;
    wait(true);
    try {
      await fn();
    } catch (err) {
      preview(undefined);
      requestAnimationFrame(() =>
        notice.current?.scrollIntoView({ block: "nearest" }),
      );
      say(
        err instanceof SyntaxError
          ? "JSON tidak valid. Periksa tanda kutip dan koma."
          : err instanceof DOMException && err.name === "QuotaExceededError"
            ? "Ruang browser penuh. Ekspor ZIP sebelum membersihkan penyimpanan."
            : err instanceof Error
              ? err.message
              : "Periksa berkas atau ruang browser.",
      );
    } finally {
      wait(false);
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
    <details
      onToggle={(e) => setOpen(e.currentTarget.open)}
      className="my-6 min-w-0 rounded-xl border bg-card p-3 text-sm md:p-5"
    >
      <summary className="cursor-pointer font-heading text-xl">
        Template Studio
      </summary>
      {open && (
        <fieldset disabled={busy} className="min-w-0">
          <div className="my-4 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-lg text-muted-foreground">
              Edit langsung, simpan draf, lalu validasi dan terbitkan tanpa
              ekspor ZIP. ZIP hanya untuk cadangan atau pindah perangkat.
              Pratinjau memakai data fiktif. Draf dan katalog demo masih lokal di browser ini.
            </p>
            <div className="flex flex-wrap gap-2">
              <details open={m.master === "infinity"} className="rounded-lg border p-2">
                <summary className="cursor-pointer">Transfer dan cadangan template (opsional)</summary>
                <div className="mt-2 flex flex-wrap gap-2">
              <label className={button + " cursor-pointer focus-within:ring-2"}>
                Impor ZIP / JSON
                <input
                  aria-label="Impor paket"
                  type="file"
                  className="sr-only"
                  accept=".zip,.json"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) receive(f);
                    e.target.value = "";
                  }}
                />
              </label>
              <button className={button} onClick={() => perform(download)} title="Cadangan atau pindah perangkat (opsional)">
                Ekspor ZIP
              </button>
                </div>
              </details>
            </div>
          </div>
          <div className="mb-4">
            <h3 className="mb-2 text-sm font-medium">Lima master undangan</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
              {flagships.map((x) => (
                <button key={x.master} data-testid={"flagship-" + x.master}
                  aria-pressed={x.master === m.master && !!m.edition}
                  className="flex flex-col overflow-hidden rounded-xl border text-left hover:border-olive aria-pressed:ring-2 aria-pressed:ring-olive"
                  onClick={() => load(structuredClone(x))}>
                  <img alt="" src={masterArt(x,true)} className="aspect-[4/5] w-full object-cover object-[50%_72%]" />
                  <span className="block px-3 pt-2 text-xs text-muted-foreground">{TIER_LABEL[x.master]}</span>
                  <strong className="block px-3 font-heading text-lg">{x.name}</strong>
                  <span className="block px-3 pb-3 pt-1 text-xs text-muted-foreground">{signature[x.master].detail}</span>
                </button>
              ))}
            </div>
          </div>
          {m.master === "infinity" && m.schema === 5 && (
            <label className="block">Mode permainan
              <select className={field} value={m.scene} onChange={e => {
                const layers = { ...m.layers };
                delete layers.map;
                load({ ...m, layers, sceneAssets: {}, scene: e.target.value === "little" ? "little" : "aurora-walk" }, family);
              }}>
                <option value="little">Jelajah empat arah</option>
                <option value="aurora-walk">Perjalanan horizontal</option>
              </select>
              <small>Ganti mode untuk mereset peta dan panorama. Gunakan Urungkan untuk memulihkan aset sebelumnya.</small>
            </label>
          )}
          <div className="my-4 flex flex-wrap items-center gap-2">
            <button
              className={button + " disabled:opacity-40"}
              disabled={!undo.length}
              onClick={() => {
                const x = undo.at(-1)!;
                forward([...redo, { m, family }]);
                remember(undo.slice(0, -1));
                load(x.m, x.family, false);
              }}
            >
              Urungkan
            </button>
            <button
              className={button + " disabled:opacity-40"}
              disabled={!redo.length}
              onClick={() => {
                const x = redo.at(-1)!;
                remember([...undo, { m, family }]);
                forward(redo.slice(0, -1));
                load(x.m, x.family, false);
              }}
            >
              Ulangi
            </button>
            {drafts.length > 0 && (
              <select
                className="max-w-full rounded border bg-background p-2"
                aria-label="Muat draf"
                value=""
                onChange={(e) => {
                  const d = drafts[Number(e.target.value)];
                  if (d) load(d.m, d.series);
                }}
              >
                <option disabled value="">
                  Muat draf ({drafts.length})
                </option>
                {drafts.map(({ m, series }, i) => (
                  <option key={i} value={i}>
                    {m.name} · {series || TIER_LABEL[m.master]}
                  </option>
                ))}
              </select>
            )}
            {sessions.length>0&&<select aria-label="Pulihkan sesi" value="" className={button} onChange={e=>{
              const session=sessions[Number(e.target.value)];
              if(session){
                setResume(session);
                load(session.m,session.series);
                enter(true)
              }
            }}>
              <option disabled value="">Pulihkan sesi ({sessions.length})</option>
              {sessions.map((item,i)=><option key={i} value={i}>{item.m.name} · {TIER_LABEL[item.m.master]}</option>)}
            </select>}
            {supportsCinema(m)&&<button type="button" className="rounded-lg bg-foreground text-background px-4 py-2 font-medium" disabled={!live} onClick={()=>{setResume(undefined);enter(true)}}>Buka Cinematic Studio</button>}
            {workspace&&<Suspense fallback={<span role="status">Menyiapkan editor…</span>}><CinematicStudio source={m} sample={sample} guest={guest} series={family} resume={resume}
              close={()=>{enter(false);setSessions(recovered())}} accept={(next,save)=>{
                if(save){
                   studioService.saveDraft(next,family);
                   refresh(studioService.drafts());
                }
                if(m!==next)load(next,family);
              }}/></Suspense>}
            <span className="text-xs text-muted-foreground">
              {family ? "Revisi seri " + family : "Desain baru"} · Format v
              {m.schema}
            </span>
          </div>
          <button
            className="mb-3 text-sm underline lg:hidden"
            onClick={() =>
              document.getElementById("studio-preview")?.scrollIntoView()
            }
          >
            Ke pratinjau
          </button>
          <div className="grid min-w-0 gap-5 lg:grid-cols-[19rem_minmax(0,1fr)]">
            <div className="min-w-0 space-y-3">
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
                {familyFor(m.master, m.scene) === "game"
                  ? "Permainan"
                  : "Undangan sinematik"}
                <select
                  className={field}
                  disabled={!!family}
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
                    disabled={!!m.cinema} title={m.cinema?"Atur palet di Cinematic Studio":undefined}
                    onChange={(e) => change({palette:e.target.value as Manifest["palette"]})}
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
              {familyFor(m.master, m.scene) === "game" && (
                <fieldset className="space-y-2 rounded-lg border p-3">
                  <legend className="px-1 font-medium">Permainan</legend>
                  <label className="block">
                    Nama dunia
                    <input
                      className={field}
                      maxLength={40}
                      value={
                        m.worldTitle ??
                        (m.master === "infinity"
                          ? "Taman Senja"
                          : "Peta bintang")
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
              {v4 && (
                <div className="space-y-3 rounded-lg border p-3">
                  <label className="block">
                    Ukuran judul · {m.titleScale}%
                    <input
                      className="block w-full accent-olive"
                      type="range"
                      min="80"
                      max="120"
                      value={m.titleScale}
                      onChange={(e) =>
                        change({ titleScale: e.target.valueAsNumber })
                      }
                    />
                  </label>
                  <label className="block">
                    Latar yang diedit
                    <select
                      className={field}
                      value={slot}
                      onChange={(e) => {
                        setSlot(e.target.value as keyof Layers);
                        showCover(false);
                      }}
                    >
                      {Object.entries(slots)
                        .filter(
                          ([k]) =>
                            k === "cover" ||
                            (m.master !== "essential" &&
                              (k !== "header" || !!m.cinema) &&
                              (k !== "map" || (m.family === "game" && m.scene !== "aurora-walk"))),
                        )
                        .map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                    </select>
                  </label>
                  {m.master === "essential" && (
                    <p className="text-xs">
                      Latar per bagian, buram dan kilau mulai Alive.
                    </p>
                  )}
                  {m.layers?.[slot] ? (
                    <>
                      {fixedMap ? (
                        <p className="text-xs">
                          Peta 1:1. Posisi dan skala dikunci agar jalan serta
                          interaksi tetap sesuai.
                        </p>
                      ) : (
                        <LayerControls
                          value={layer}
                          change={editLayer}
                          effects={m.master !== "essential"}
                        />
                      )}
                      {slot !== "cover" && (
                        <button
                          className="underline"
                          onClick={() => {
                            const layers = { ...m.layers };
                            delete layers[slot];
                            change({ layers });
                          }}
                        >
                          Hapus latar bagian
                        </button>
                      )}
                    </>
                  ) : (
                    <button className={button} onClick={() => editLayer({})}>
                      Pakai ilustrasi bawaan
                    </button>
                  )}
                </div>
              )}
              <label className="block">
                Aset {slots[slot]} · JPG, PNG, WebP hingga 2 MB
                <input
                  type="file"
                  className={field}
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f)
                      void perform(async () =>
                        setImage(await upload(f, fixedMap ? "map" : undefined)),
                      );
                    e.target.value = "";
                  }}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button className={button} onClick={() => setImage("")}>
                  Foto bawaan
                </button>
                {assets.map((id) => (
                  <button
                    key={id}
                    aria-pressed={selected === id}
                    className="aria-pressed:ring-2"
                    onClick={() => void perform(() => setImage(id))}
                  >
                    <img
                      src={artwork(id)!}
                      className="size-12 object-cover"
                      alt={"Aset " + id.slice(0, 6)}
                    />
                  </button>
                ))}
              </div>
              {m.master === "essential" && !m.cinema && m.schema >= 4 && (m.schema === 6 ? (
                <MotionEditor tracks={m.motionTracks!} assets={assets} change={motionTracks => change({motionTracks})} perform={perform}/>
              ) : (
                <button type="button" className={button} onClick={()=>load({...m, schema:6, masterVersion:"1", sceneAssets:{}, motionTracks:[]},family)}>Aktifkan Motion Studio v6</button>
              ))}
              {v4 && (
                <details
                  className="rounded-lg border p-3"
                  data-testid="asset-pack-studio"
                >
                  <summary className="cursor-pointer font-medium">
                    Asset Pack & prompt AI
                  </summary>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Gerak dan posisi kamera tetap. Ganti aset sesuai slot
                    master. Untuk mekanisme baru, buat master berversi melalui
                    kode.
                  </p>
                  {m.schema === 4 && (
                    <button
                      type="button"
                      className={button + " mt-3"}
                      onClick={() =>
                        load(
                          {
                            ...m,
                            schema: 5,
                            masterVersion: "1",
                            sceneAssets: {},
                          },
                          family,
                        )
                      }
                    >
                      Tingkatkan draf ke standar aset v5
                    </button>
                  )}
                  {m.schema >= 5 &&
                    Object.entries(sceneSlots(m.scene, m.edition)).map(([key, s]) => (
                      <div key={key} className="my-3 border-t pt-3">
                        <p className="font-medium">
                          {s.label} · {s.width}:{s.height}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {s.description}
                        </p>
                        <img
                          alt={s.label}
                          className="my-2 max-h-40 w-full rounded object-contain"
                          src={
                            artwork(
                              m.sceneAssets?.[key as keyof SceneAssets],
                            ) ||
                            filmArt(m, key)
                          }
                        />
                        <label
                          className={button + " inline-block cursor-pointer"}
                        >
                          Ganti {s.label}
                          <input
                            aria-label={"Ganti " + s.label}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f)
                                void perform(async () =>
                                  change({
                                    sceneAssets: {
                                      ...m.sceneAssets,
                                      [key]: await upload(
                                        f,
                                        key as keyof SceneAssets,
                                        m.edition,
                                      ),
                                    },
                                  }),
                                );
                              e.target.value = "";
                            }}
                          />
                        </label>
                        {m.sceneAssets?.[key as keyof SceneAssets] && (
                          <button
                            className={button}
                            onClick={() => {
                              const next = { ...m.sceneAssets };
                              delete next[key as keyof SceneAssets];
                              change({ sceneAssets: next });
                            }}
                          >
                            Pulihkan ilustrasi
                          </button>
                        )}
                      </div>
                    ))}
                  <label className="mt-3 block">
                    Tema aset baru
                    <input
                      value={assetTheme}
                      onChange={(e) => {
                        setAssetTheme(e.target.value);
                        setPrompt("");
                      }}
                      className={field}
                      placeholder="Misal taman sakura"
                    />
                  </label>
                  {m.edition && <AssetRecipes design={m} theme={assetTheme} change={change} perform={perform} />}
                  <button
                    type="button"
                    className={button + " mt-2"}
                    onClick={() => setPrompt(promptFor(m, assetTheme))}
                  >
                    Buat prompt AI
                  </button>
                  {prompt && (
                    <>
                      <textarea
                        className={field}
                        rows={8}
                        readOnly
                        aria-label="Prompt penggantian aset"
                        value={prompt}
                      />
                      <button
                        className={button + " mt-2"}
                        onClick={() =>
                          perform(async () => {
                            await navigator.clipboard.writeText(prompt);
                            say("Prompt disalin.");
                          })
                        }
                      >
                        Salin prompt
                      </button>
                    </>
                  )}
                </details>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  className={button}
                  onClick={() =>
                    perform(() => {
                      studioService.saveDraft(m, family);
                      refresh(studioService.drafts());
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
                      load({ ...m, name: m.name.slice(0, 45) + " II" });
                    }}
                  >
                    Duplikasi
                  </button>
                )}
              </div>
              <p
                ref={notice}
                role="status"
                className={message ? "rounded-lg bg-muted p-3 break-words" : ""}
              >
                {busy ? "Memproses…" : message}
              </p>
              <p className="text-xs text-muted-foreground">
                Simpan hingga 30 draf terakhir. Nama yang sama dalam satu seri
                memperbarui draf sebelumnya.
              </p>
            </div>
            <div
              id="studio-preview"
              className="min-w-0 scroll-mt-20 self-start rounded-xl bg-muted p-1 md:p-3 lg:sticky lg:top-4"
            >
              <details className="mb-2 text-xs">
                <summary className="cursor-pointer p-2">
                  Uji nama dan teks panjang
                </summary>
                <div className="mt-1 grid gap-2 p-2 sm:grid-cols-2">
                  <label>
                    Judul contoh
                    <input
                      className={field}
                      maxLength={110}
                      placeholder="Dimas & Anisa"
                      value={sample}
                      onChange={(e) => setSample(e.target.value)}
                    />
                  </label>
                  <label>
                    Tamu contoh
                    <input
                      className={field}
                      maxLength={80}
                      placeholder="Tamu Undangan"
                      value={guest}
                      onChange={(e) => setGuest(e.target.value)}
                    />
                  </label>
                  <p className="sm:col-span-2">
                    Hanya untuk pratinjau. Gunakan data fiktif. Contoh tidak
                    masuk ke ZIP atau katalog.
                  </p>
                </div>
              </details>
              <div className="mb-3 flex flex-wrap justify-center gap-2">
                {[360, 768, 1200].map((w) => (
                  <button
                    className={button + " aria-pressed:bg-background"}
                    key={w}
                    aria-pressed={width === w}
                    onClick={() => resize(w)}
                  >
                    {w} px
                  </button>
                ))}
                <button className={button} onClick={() => showCover(!cover)}>
                  {cover ? "Lihat isi" : "Lihat sampul"}
                </button>
              </div>
              <div className="overflow-auto">
                {live ? (
                  <Preview
                    sample={sample}
                    guest={guest}
                    design={live}
                    width={width}
                    cover={cover}
                    slot={slot}
                  />
                ) : (
                  <p className="p-6">{problem}</p>
                )}
              </div>
            </div>
          </div>
          <details className="my-5">
            <summary className="cursor-pointer">
              Panduan pengembang · manifest JSON
            </summary>
            <p className="my-3">
              Master mengatur interaksi dan paket minimum. Palet, aksen, gerak
              dan sampul dapat diubah. JSON hanya berisi konfigurasi. Ekspor ZIP
              untuk membawa aset tambahan ke perangkat lain. JSON hanya merujuk
              aset di browser ini. HTML dan skrip tidak didukung.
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
                  if (f) receive(f);
                  e.target.value = "";
                }}
              />
            </label>
          </details>
          <h3 className="font-medium">Riwayat versi</h3>
          {versions.length === 0 && (
            <p className="py-3 text-muted-foreground">
              Desain akan muncul di sini setelah terbit.
            </p>
          )}
          {versions.map((t) => (
            <div
              className="flex flex-wrap items-center gap-3 border-t py-2"
              key={t.id}
            >
              <img
                className="size-10 rounded-lg object-cover"
                src={artwork(t.manifest?.asset) ?? t.thumbnail}
                alt=""
              />
              <span>
                {t.name} · v{t.version} ·{" "}
                {t.status === "published" ? "Terbit" : "Arsip"}
              </span>
              <button
                className={button}
                onClick={() => {
                  load(t.manifest!, t.series!);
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
        </fieldset>
      )}
    </details>
  );
}
