import { storageError } from "./cinemaRecovery";
import { bundled } from "@/features/media/bundled";
import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Copy,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Upload,
} from "lucide-react-upstream";
import { destinations } from "../invitation-runtime/sections";
import { artwork, upload } from "./manifest";
import { emptyLayer, type Layer } from "./models";
import { studioService } from "@/services/studio";
import {
  motionSlots,
  MAX_TRACKS,
  presets,
  type Frame,
  type MotionTrack,
  type MotionSlot,
} from "./motion";
import {
  atmospheres,
  colors,
  effects,
  fonts,
  gates,
  looks,
  normalTrack,
  transitions,
  type FilmDesign,
  type SceneStyle,
  type TrackStyle,
} from "./cinema";
import { trackName, type Panel } from "./cinemaTools";
type Props = {
  design: FilmDesign;
  slot: MotionSlot;
  scene: SceneStyle;
  panel: Panel;
  track?: MotionTrack;
  tracks: MotionTrack[];
  frame: number;
  change: (p: Partial<FilmDesign>, key?: string) => void;
  editScene: (p: Partial<SceneStyle>) => void;
  patch: (t: MotionTrack, p: Partial<MotionTrack>) => void;
  pick: (t: MotionTrack, i?: number) => void;
  add: (t?: MotionTrack, destination?: MotionSlot, asset?: string) => void;
  slots: [string, string][];
  remove: (t: MotionTrack) => void;
  run: () => void;
  notify: (msg: string) => void;
  setBusy: (value: boolean) => void;
  seek: (n: number) => void;
};
function Range({
  label,
  value,
  min,
  max,
  unit = "",
  set,
  step = 1,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  step?: number;
  set: (n: number) => void;
}) {
  const [draft, edit] = useState<string | null>(null);
  function commit(raw: string) {
    if (raw.trim() && Number.isFinite(Number(raw))) {
      const n = Math.max(min, Math.min(max, Math.round(Number(raw))));
      if (n !== value) set(n);
    }
    edit(null);
  }
  return (
    <div className="rc-range">
      <span>
        {label}
        <span className="rc-value">
          <input
            type="number"
            inputMode={min < 0 ? "text" : "numeric"}
            aria-label={"Nilai " + label}
            min={min}
            max={max}
            step={1}
            value={draft ?? value}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => edit(e.target.value)}
            onBlur={(e) => commit(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.blur();
              }
              if (e.key === "Escape") {
                e.stopPropagation();
                e.preventDefault();
                edit(null);
              }
            }}
          />
          {unit}
        </span>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={value % step ? 1 : step}
        value={value}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </div>
  );
}
function Select<K extends string>({
  label,
  value,
  options,
  set,
}: {
  label: string;
  value: K;
  options: Record<string, string | undefined>;
  set: (n: K) => void;
}) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value as K)}
      >
        {Object.entries(options).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}
function Color({
  label,
  value,
  set,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
}) {
  return (
    <label className="rc-color">
      {label}
      <span>
        <input
          type="color"
          aria-label={label}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
        {value.toUpperCase()}
      </span>
    </label>
  );
}
function Switch({
  label,
  value,
  set,
}: {
  label: string;
  value: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <label className="rc-toggle">
      {label}
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => set(e.target.checked)}
      />
    </label>
  );
}
const curves = {
  linear: "Konstan",
  "ease-in": "Makin cepat",
  "ease-out": "Melambat",
  "ease-in-out": "Halus",
};
const presetsLabel = {
  float: "Melayang",
  sway: "Bergoyang",
  enter: "Masuk",
  pulse: "Berdenyut",
};
const fontList = Object.fromEntries(fonts.map((f) => [f, f])) as Record<
  (typeof fonts)[number],
  string
>;
const allActions = { ...destinations, "": "Tanpa aksi" };
function AudioSample({ volume, loop }: { volume: number; loop: boolean }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  return (
    <audio
      controls
      preload="none"
      src={bundled("/taman.mp3")}
      loop={loop}
      ref={(el) => {
        ref.current = el;
        if (el) el.volume = volume / 100;
      }}
    />
  );
}
export function CinemaPanels({
  design: m,
  slot,
  scene: s,
  panel,
  track: t,
  tracks,
  frame,
  change,
  editScene,
  patch,
  pick,
  add,
  slots,
  remove,
  run,
  notify,
  setBusy,
  seek,
}: Props) {
  const c = m.cinema,
    g = gates(m.master),
    st = (t && c.tracks[t.id]) || normalTrack;
  const cover = slot === "cover",
    poster = cover || slot === "header";
  const sharedCover = cover || (poster && !g.depth);
  const layerKey = sharedCover ? "cover" : slot;
  const layer = m.layers?.[layerKey] ?? emptyLayer;
  const layerAsset = sharedCover ? m.asset : layer.asset;
  const settings = (p: Partial<typeof c>, key = Object.keys(p).join()) =>
    change({ cinema: { ...c, ...p } }, key);
  const style = (p: Partial<TrackStyle>) => {
    if (t)
      settings(
        { tracks: { ...c.tracks, [t.id]: { ...st, ...p } } },
        t.id + ":" + Object.keys(p).join(),
      );
  };
  const writeLayer = (p: Partial<Layer>) =>
    change(
      { layers: { ...m.layers, [layerKey]: { ...layer, ...p } } },
      layerKey + ":" + Object.keys(p).join(),
    );
  const chooseImage = (id: string) => {
    if (panel === "background") {
      const sections = {
        ...c.sections,
        [slot]: { ...s, fill: "master" as const },
      };
      const layers = { ...m.layers };
      if (!sharedCover) {
        if (id) layers[layerKey] = { ...layer, asset: id };
        else delete layers[layerKey];
      }
      change({
        cinema: { ...c, sections },
        layers,
        ...(sharedCover ? { asset: id } : {}),
      });
    } else if (t) {
      const styles = { ...c.tracks, [t.id]: { ...st, source: "art" as const } };
      change({
        cinema: { ...c, tracks: styles },
        motionTracks: m.motionTracks.map((a) =>
          a.id === t.id ? { ...a, asset: id } : a,
        ),
      });
    }
  };
  const assets =
    panel === "assets" || panel === "background" ? studioService.assets() : [];
  const imagePicker = (
    <>
      <label className="rc-upload">
        <Upload /> {panel === "background" ? "Unggah latar" : "Ganti gambar"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={panel === "background" ? "Unggah latar" : "Ganti gambar"}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setBusy(true);
            try {
              const id = await upload(file);
              chooseImage(id);
              notify("Gambar siap digunakan.");
            } catch (err) {
              notify(storageError(err));
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      <small>PNG transparan, JPG atau WebP hingga 2 MB.</small>
      {!!assets.length && (
        <div className="rc-swatches">
          {assets.map((id) => (
            <button
              key={id}
              aria-label={"Gunakan " + id.slice(0, 8)}
              aria-pressed={
                id === (panel === "background" ? layerAsset : t?.asset)
              }
              onClick={() => chooseImage(id)}
            >
              <img src={artwork(id)!} alt="" />
            </button>
          ))}
        </div>
      )}
      <button onClick={() => chooseImage("")}>
        {panel === "background"
          ? "Pulihkan latar master"
          : "Gunakan daun bawaan"}
      </button>
    </>
  );
  const layerPicker = tracks.length ? (
    <Select
      label="Layer aktif"
      value={t?.id ?? ""}
      options={Object.fromEntries(
        tracks.map((v, i) => [v.id, trackName(v, i, c.tracks[v.id])]),
      )}
      set={(id) => pick(tracks.find((a) => a.id === id)!)}
    />
  ) : null;
  const addButton = (
    <button
      className="rc-primary"
      disabled={m.motionTracks.length >= MAX_TRACKS}
      onClick={() => add()}
    >
      <Plus />
      Tambah aset
    </button>
  );
  const noLayer = (
    <>
      <p>Pilih atau tambahkan aset di bagian ini.</p>
      {addButton}
    </>
  );
  const move = (dir: number) => {
    if (!t) return;
    const order = [...m.motionTracks],
      i = order.indexOf(t),
      j = order.indexOf(tracks[tracks.indexOf(t) + dir]);
    if (j < 0) return;
    [order[i], order[j]] = [order[j], order[i]];
    change({ motionTracks: order });
  };
  const index = t ? Math.min(t.frames.length - 1, frame) : 0;
  const point = t?.frames[index];
  const setFrame = (p: Partial<Frame>) => {
    if (t && point) {
      patch(t, {
        frames: t.frames.map((f, i) => (index === i ? { ...f, ...p } : f)),
      });
      seek(t.delay + (t.duration * (p.at ?? point.at)) / 100);
    }
  };
  const edit = (
    key: keyof SceneStyle,
    label: string,
    min: number,
    max: number,
    unit = "",
    step = 1,
  ) => (
    <Range
      key={key}
      label={label}
      min={min}
      max={max}
      unit={unit}
      step={step}
      value={s[key] as number}
      set={(n) => editScene({ [key]: n })}
    />
  );
  const restricted = (
    <p>
      Fitur ini tersedia mulai Alive. Pilih master Alive, Story, atau film
      Beyond di Template Studio.
    </p>
  );
  if (panel === "assets")
    return (
      <>
        <div className="rc-import-row">
          {addButton}
          <label className="rc-upload" title="Unggah gambar sebagai layer baru">
            <Upload /> Unggah
            <input
              type="file"
              aria-label="Unggah layer baru"
              disabled={m.motionTracks.length >= MAX_TRACKS}
              accept="image/png,image/jpeg,image/webp"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.currentTarget.value = "";
                if (!file) return;
                setBusy(true);
                try {
                  const id = await upload(file);
                  add(undefined, slot, id);
                  notify("Gambar ditambahkan sebagai layer baru.");
                } catch (err) {
                  notify(storageError(err));
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
        </div>
        <small>
          {m.motionTracks.length} dari {MAX_TRACKS} layer di template ini. Seret
          aset untuk memindahkan, atau tarik kotak hijau untuk mengubah ukuran.
        </small>
        {!t ? null : (
          <>
            {layerPicker}
            <label>
              Nama layer
              <input
                type="text"
                maxLength={40}
                value={st.label}
                placeholder={trackName(t, tracks.indexOf(t))}
                onChange={(e) => style({ label: e.target.value })}
              />
            </label>
            <div className="rc-tools">
              <button
                title="Naik satu layer"
                aria-label="Naik satu layer"
                disabled={tracks.indexOf(t) === tracks.length - 1}
                onClick={() => move(1)}
              >
                <ArrowUp />
              </button>
              <button
                title="Turun satu layer"
                aria-label="Turun satu layer"
                disabled={tracks.indexOf(t) === 0}
                onClick={() => move(-1)}
              >
                <ArrowDown />
              </button>
              <button
                aria-label={st.hidden ? "Tampilkan layer" : "Sembunyikan layer"}
                onClick={() => style({ hidden: !st.hidden })}
              >
                {st.hidden ? <EyeOff /> : <Eye />}
              </button>
              <button
                title="Duplikasi layer"
                aria-label="Duplikasi layer"
                disabled={m.motionTracks.length >= MAX_TRACKS}
                onClick={() => add(t)}
              >
                <Copy />
              </button>
              <button
                title="Hapus layer"
                aria-label="Hapus layer"
                onClick={() => remove(t)}
              >
                <Trash2 />
              </button>
            </div>
            <div className="rc-pair">
              <button onClick={() => patch(t, { left: 50, top: 50 })}>
                Ke tengah
              </button>
              <select
                aria-label="Salin layer ke bagian lain"
                disabled={m.motionTracks.length >= MAX_TRACKS}
                value=""
                onChange={(e) => add(t, e.currentTarget.value as MotionSlot)}
              >
                <option value="" disabled>
                  Salin ke…
                </option>
                {slots
                  .filter(([key]) => key !== slot)
                  .map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
              </select>
            </div>
            <Select
              label="Sumber gambar"
              options={{
                art: "Ornamen master",
                photo: "Foto sampul pelanggan",
                ...(m.master === "beyond" ? { clock: "Jam", letter: "Surat", flower: "Bunga" } : {}),
              }}
              value={st.source}
              set={(v) => style({ source: v })}
            />
            {st.source === "art" && imagePicker}
            <div className="rc-pair">
              {(["left", "top", "size"] as const).map((k) => (
                <Range
                  key={k}
                  label={
                    { left: "Posisi X", top: "Posisi Y", size: "Ukuran" }[k]
                  }
                  min={k === "size" ? 4 : 0}
                  max={k === "size" ? 50 : 100}
                  unit="%"
                  value={t[k]}
                  set={(n) => patch(t, { [k]: n })}
                />
              ))}
              <Range
                label="Rotasi dasar"
                min={-180}
                max={180}
                unit="°"
                value={st.rotation}
                set={(rotation) => style({ rotation })}
              />
            </div>
          </>
        )}
      </>
    );
  if (panel === "motion")
    return (
      <>
        <Select
          label="Animasi teks"
          options={effects}
          value={s.title}
          set={(title) => editScene({ title })}
        />
        {!poster && (
          <Select
            label="Animasi foto"
            options={effects}
            value={s.photo}
            set={(photo) => editScene({ photo })}
          />
        )}
        <button onClick={run}>Putar adegan</button>
        {!t || !point ? (
          noLayer
        ) : (
          <>
            {layerPicker}
            <div className="rc-pair">
              {(Object.keys(presetsLabel) as (keyof typeof presets)[]).map(
                (k) => (
                  <button
                    key={k}
                    onClick={() => {
                      patch(t, {
                        frames: structuredClone(presets[k]),
                        repeat: k === "enter" ? "once" : "loop",
                      });
                      pick(t, 0);
                      run();
                    }}
                  >
                    {presetsLabel[k]}
                  </button>
                ),
              )}
            </div>
            {g.depth && !cover && (
              <Select
                label="Pemicu gerakan"
                options={{ time: "Waktu", scroll: "Posisi gulir" }}
                value={st.basedOn}
                set={(basedOn) => style({ basedOn })}
              />
            )}
            {st.basedOn === "time" && (
              <Switch
                label="Ulangi gerakan"
                value={t.repeat === "loop"}
                set={(v) => patch(t, { repeat: v ? "loop" : "once" })}
              />
            )}
            <Select
              label="Kurva gerakan"
              value={t.easing}
              options={curves}
              set={(easing) => patch(t, { easing })}
            />
            <Range
              label="Durasi"
              min={300}
              max={20000}
              step={50}
              value={t.duration}
              unit=" ms"
              set={(duration) => patch(t, { duration })}
            />
            <Range
              label="Jeda"
              min={0}
              max={5000}
              step={50}
              value={t.delay}
              unit=" ms"
              set={(delay) => patch(t, { delay })}
            />
            <div className="rc-tools">
              {t.frames.map((f, i) => (
                <button
                  key={i}
                  aria-pressed={i === index}
                  onClick={() => pick(t, i)}
                >
                  {f.at}%
                </button>
              ))}
            </div>
            {index > 0 && index < t.frames.length - 1 && (
              <Range
                label="Waktu keyframe"
                min={t.frames[index - 1].at + 1}
                max={t.frames[index + 1].at - 1}
                unit="%"
                value={point.at}
                set={(at) => setFrame({ at })}
              />
            )}
            <div className="rc-pair">
              {(
                [
                  ["x", "Geser X", -100, 100],
                  ["y", "Geser Y", -100, 100],
                  ["scale", "Skala", 20, 180],
                  ["rotate", "Rotasi", -180, 180],
                  ["opacity", "Opasitas", 0, 100],
                ] as const
              ).map(([key, label, min, max]) => (
                <Range
                  key={key}
                  label={label}
                  min={min}
                  max={max}
                  unit={key === "rotate" ? "°" : "%"}
                  value={point[key]}
                  set={(n) => setFrame({ [key]: n })}
                />
              ))}
            </div>
            <button
              disabled={index === 0 || index === t.frames.length - 1}
              onClick={() => {
                patch(t, { frames: t.frames.filter((_, i) => i !== index) });
                pick(t, 0);
              }}
            >
              Hapus keyframe
            </button>
          </>
        )}
      </>
    );
  if (panel === "scene")
    return (
      <>
        <p>
          Efek masuk untuk {motionSlots[slot]}. Atur tiap bagian secara
          terpisah.
        </p>
        <div className="rc-pair">
          {Object.entries(transitions)
            .filter(([k]) => g.depth || k !== "curtain")
            .map(([key, name]) => (
              <button
                key={key}
                aria-pressed={key === s.transition}
                onClick={() => {
                  editScene({ transition: key as SceneStyle["transition"] });
                  run();
                }}
              >
                {name}
              </button>
            ))}
        </div>
        {(s.transition === "zoomIn" || s.transition === "zoomDeep") && (
          <small>{s.transition === "zoomIn"
            ? "Adegan muncul dari 72% ke ukuran normal."
            : "Latar mendekat dari 100% ke 135%; teks dan formulir tetap pada ukuran aslinya."}</small>
        )}
        {g.depth && !cover && (
          <Select
            label="Pemicu transisi"
            options={{ enter: "Saat terlihat", scroll: "Ikuti gulir" }}
            value={s.trigger}
            set={(trigger) => editScene({ trigger })}
          />
        )}
        {s.trigger === "scroll"
          ? edit("overlap", "Rentang gulir", 10, 80, "%")
          : edit("duration", "Durasi transisi", 200, 3000, " ms", 50)}
        <Select
          label="Kurva transisi"
          value={s.curve}
          options={curves}
          set={(curve) => editScene({ curve })}
        />
        <button onClick={run}>Putar transisi</button>
      </>
    );
  if (panel === "background")
    return (
      <>
        <Select
          label="Jenis latar"
          value={s.fill}
          options={{
            master: "Ilustrasi atau foto",
            solid: "Warna rata",
            gradient: "Gradien",
          }}
          set={(fill) => editScene({ fill })}
        />
        {s.fill !== "master" ? (
          <>
            <Color
              label="Warna awal"
              value={s.from}
              set={(from) => editScene({ from })}
            />
            {s.fill === "gradient" && (
              <>
                <Color
                  label="Warna akhir"
                  value={s.to}
                  set={(to) => editScene({ to })}
                />
                {edit("angle", "Arah gradien", 0, 360, "°")}
              </>
            )}
          </>
        ) : poster || g.depth ? (
          <>
            <small>
              {sharedCover
                ? (m.scene === "aurora-film"
                    ? "Sampul terpisah dari panorama halaman dalam."
                    : "Halaman dalam memakai sampul jika belum memiliki latar sendiri.")
                : "Gambar ini hanya untuk bagian yang dipilih."}
            </small>
            {imagePicker}
            {(
              [
                ["focus", "Fokus gambar", 0, 100],
                ["zoom", "Perbesaran", 100, 200],
                ["blur", "Buram", 0, 16],
                ["glare", "Kilau", 0, 50],
              ] as const
            ).map(([k, label, min, max]) =>
              g.depth || k === "focus" || k === "zoom" ? (
                <Range
                  key={k}
                  label={label}
                  min={min}
                  max={max}
                  unit={k === "blur" ? " px" : "%"}
                  value={layer[k]}
                  set={(n) => writeLayer({ [k]: n })}
                />
              ) : null,
            )}
          </>
        ) : (
          <small>
            Essential mendukung gambar sampul dan warna atau gradien per bagian.
            Foto per bagian mulai Alive.
          </small>
        )}
        <Select
          label="Gerak latar"
          value={s.background}
          options={{
            still: "Diam",
            push: "Zoom in lambat",
            pull: "Zoom out lambat",
            drift: "Pan horizontal",
          }}
          set={(background) => editScene({ background })}
        />
        <button onClick={run}>Putar gerakan</button>
      </>
    );
  if (panel === "style")
    return (
      <>
        <Select
          label="Palet dasar"
          value={m.palette}
          options={{ sage: "Sage", royal: "Royal", editorial: "Editorial" }}
          set={(palette) => {
            const [paper, ink, soft] = colors[palette];
            change({ palette, cinema: { ...c, paper, ink, soft } });
          }}
        />
        <Color
          label="Kertas"
          value={c.paper}
          set={(paper) => settings({ paper })}
        />
        <Color label="Teks" value={c.ink} set={(ink) => settings({ ink })} />
        <Color
          label="Latar kedua"
          value={c.soft}
          set={(soft) => settings({ soft })}
        />
        <Color
          label="Aksen"
          value={m.accent}
          set={(accent) => change({ accent })}
        />
        <Select
          label="Huruf judul"
          value={c.heading}
          options={fontList}
          set={(heading) => settings({ heading })}
        />
        <Select
          label="Huruf isi"
          value={c.body}
          options={fontList}
          set={(body) => settings({ body })}
        />
        <Range
          label="Ukuran judul"
          min={80}
          max={120}
          unit="%"
          value={m.titleScale!}
          set={(titleScale) => change({ titleScale })}
        />
        <Select
          label="Gerak undangan"
          options={{ full: "Penuh", soft: "Minim gerak" }}
          value={m.motion}
          set={(motion) => change({ motion })}
        />
      </>
    );
  if (panel === "depth")
    return !g.depth ? (
      restricted
    ) : cover ? (
      <p>
        Pilih bagian setelah sampul untuk mengatur kedalaman saat menggulir.
      </p>
    ) : (
      <>
        {edit("depth", "Kedalaman latar", -30, 30, "%")}
        {t ? (
          <>
            {layerPicker}
            <Range
              label="Kedalaman layer"
              min={-30}
              max={30}
              unit="%"
              value={st.depth}
              set={(depth) => style({ depth })}
            />
          </>
        ) : (
          noLayer
        )}
        <small>
          Nilai positif dan negatif menggeser layer ke arah berlawanan. Uji
          dengan menggulir di mode tamu.
        </small>
      </>
    );
  if (panel === "camera")
    return !g.depth ? (
      restricted
    ) : (
      <>
        <Switch
          label="Kamera aktif"
          value={s.camera}
          set={(camera) => editScene({ camera })}
        />
        {s.camera && (
          <>
            {(["", "end"] as const).map((p) => (
              <div key={p} className="rc-stack">
                <strong>{p ? "Akhir" : "Awal"}</strong>
                <div className="rc-pair">
                  {edit(
                    p ? "endX" : "x",
                    "Fokus X " + (p ? "akhir" : "awal"),
                    0,
                    100,
                    "%",
                  )}
                  {edit(
                    p ? "endY" : "y",
                    "Fokus Y " + (p ? "akhir" : "awal"),
                    0,
                    100,
                    "%",
                  )}
                </div>
                {edit(
                  p ? "endZoom" : "zoom",
                  "Zoom " + (p ? "akhir" : "awal"),
                  100,
                  g.advanced ? 220 : 150,
                  "%",
                )}
              </div>
            ))}
            <small>
              Perbesar gambar di atas 100% untuk menggeser titik fokus. Kamera
              sampul bergerak otomatis. Bagian dalam mengikuti gulir.
            </small>
            <button onClick={run}>
              <Camera />
              Uji kamera
            </button>
          </>
        )}
      </>
    );
  if (panel === "light")
    return (
      <>
        {t ? (
          <>
            {layerPicker}
            <Select
              label="Masker gambar"
              options={looks}
              value={st.mask}
              set={(mask) => style({ mask })}
            />
          </>
        ) : (
          noLayer
        )}
        {edit("shade", "Bayangan", 0, 65, "%")}
        {g.depth ? (
          edit("light", "Cahaya", 0, 60, "%")
        ) : (
          <small>Cahaya dan kilau mulai paket Alive.</small>
        )}
      </>
    );
  if (panel === "audio")
    return (
      <>
        <Switch
          label="Musik aktif secara default"
          value={c.audio.enabled}
          set={(enabled) => settings({ audio: { ...c.audio, enabled } })}
        />
        <p>Taman Senja · Lagu bawaan</p>
        <AudioSample loop={c.audio.loop} volume={c.audio.volume} />
        <Range
          label="Volume"
          value={c.audio.volume}
          min={0}
          max={100}
          unit="%"
          set={(volume) => settings({ audio: { ...c.audio, volume } })}
        />
        <Switch
          label="Ulangi lagu"
          value={c.audio.loop}
          set={(loop) => settings({ audio: { ...c.audio, loop } })}
        />
        <small>
          Tamu memutar musik lewat tombol. Pelanggan dapat menonaktifkannya atau
          memakai unggahan sendiri mulai Alive.
        </small>
      </>
    );
  if (panel === "actions")
    return !g.interaction ? (
      <p>
        Objek yang dapat ditekan tersedia di film Beyond. RSVP tetap tersedia di
        semua paket.
      </p>
    ) : cover ? (
      <p>
        Pilih bagian dalam undangan. Tombol sampul digunakan untuk membuka
        undangan.
      </p>
    ) : t ? (
      <>
        {layerPicker}
        <Select
          label="Saat objek ditekan"
          value={st.link}
          options={
            Object.fromEntries(
              Object.entries(allActions).filter(([k]) => k !== slot),
            ) as typeof allActions
          }
          set={(link) => style({ link })}
        />
        <label>
          Nama tombol
          <input
            type="text"
            value={st.label}
            maxLength={40}
            onChange={(e) => style({ label: e.target.value })}
          />
        </label>
        <small>
          Pilih informasi yang akan dibuka dalam popup. Tanpa aksi, objek
          hanya bergerak. Bagian tujuan tetap dapat dibuka lewat tombolnya
          sendiri. Uji di Mode tamu. Jika tujuan tidak tersedia atau
          disembunyikan, aksi tidak ditampilkan.
        </small>
      </>
    ) : (
      noLayer
    );
  return !g.depth ? (
    restricted
  ) : (
    <>
      <Select
        label="Jenis partikel"
        value={s.particles}
        options={atmospheres}
        set={(particles) => editScene({ particles })}
      />
      {s.particles !== "none" && (
        <>
          <Color
            label="Warna partikel"
            value={s.color}
            set={(color) => editScene({ color })}
          />
          {edit("count", "Jumlah", 1, 20)}
          {edit("radius", "Ukuran", 2, 16, " px")}
          {edit("wind", "Arah angin", -50, 50, "%")}
          {edit("speed", "Durasi jatuh", 3, 24, " s")}
          <button onClick={run}>Putar partikel</button>
        </>
      )}
    </>
  );
}
