import { signature, type Edition } from "./signature";
import type { Scene } from "./models";
import type { Manifest } from "./manifest";
export type SceneAssets = Partial<Record<"vista" | "panorama", string>>;
export const MASTER_VERSION = "1" as const;
export const panoramaSlots = {
  vista: {
    label: "Langit & danau",
    width: 992,
    height: 1586,
    ratio: 992 / 1586,
    description:
      "Langit kosong di bagian atas, danau di tengah, jalan dan vegetasi di bawah. Titik kamera (0.50, 0.50) sampai (0.56, 0.63), zoom hingga 1.4.",
  },
  panorama: {
    label: "Dunia perkemahan",
    width: 1774,
    height: 887,
    ratio: 2,
    description:
      "Panorama horizontal utuh. Objek acara sekitar x=0.13, fokus pasangan x=0.42, cahaya utama x=0.53 y=0.85, area kanan x=0.87. Letakkan langit/ruang teks di atas. Tidak boleh ada teks atau QR yang tercetak di gambar.",
  },
} as const;
export function sceneSlots(scene?: Scene, edition?: Edition) {
  if (edition && scene === "aurora-film") return {
    vista: { ...panoramaSlots.vista, width: 864, height: 1536, ratio: 9 / 16, label: "Pintu istana", description: "Pintu di tengah bawah, bingkai di tepi dan ruang judul di tengah atas. Kamera maju menuju pintu." },
    panorama: { ...panoramaSlots.panorama, label: "Meja istana", description: "Panorama 2:1. Meja kosong di 64–82% tinggi gambar, menyambung sepanjang lebar. Jam, surat dan bunga dipasang di Studio." },
  };
  return scene === "aurora-film"
    ? panoramaSlots
    : scene === "aurora-walk" ? {panorama: {...panoramaSlots.panorama, label:"Panorama perjalanan horizontal", description:"Latar dua banding satu, jalan horizontal utuh pada y 72% untuk desa atau 84% untuk perkemahan, ruang aman untuk marker checkpoint, tanpa teks atau QR."}}
    : ({} as Partial<typeof panoramaSlots>);
}
export function checkRatio(
  key: keyof SceneAssets | "map",
  width: number,
  height: number,
  edition?: Edition,
) {
  const spec =
    key === "map"
      ? { label: "Peta permainan", width: 1024, height: 1024, ratio: 1 }
      : sceneSlots("aurora-film", edition)[key]!;
  if (
    width < 320 ||
    height < 240 ||
    Math.abs(width / height / spec.ratio - 1) > 0.015
  )
    throw Error(
      spec.label +
        ": rasio harus " +
        spec.width +
        ":" +
        spec.height +
        " (toleransi 1,5%).",
    );
}
// Studio writes a bounded WebP. Read dimensions from its header for immediate validation.
export function webpSize(url: string) {
  if (!url.startsWith("data:image/webp;base64,"))
    throw Error("Aset master harus WebP dari Studio.");
  const b = Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));
  const text = (i: number, n: number) =>
    String.fromCharCode(...b.slice(i, i + n));
  const u24 = (i: number) => b[i] + b[i + 1] * 256 + b[i + 2] * 65536;
  if (b.length < 30 || text(0, 4) !== "RIFF" || text(8, 4) !== "WEBP")
    throw Error("WebP tidak valid.");
  const k = text(12, 4);
  if (k === "VP8X") return [1 + u24(24), 1 + u24(27)] as const;
  if (k === "VP8L")
    return [
      1 + (b[21] | ((b[22] & 63) << 8)),
      1 + ((b[22] >> 6) | (b[23] << 2) | ((b[24] & 15) << 10)),
    ] as const;
  if (k === "VP8 " && b[23] === 157 && b[24] === 1 && b[25] === 42)
    return [
      (b[26] | (b[27] << 8)) & 16383,
      (b[28] | (b[29] << 8)) & 16383,
    ] as const;
  throw Error("Header WebP tidak didukung.");
}
export function promptFor(m: Manifest, theme: string) {
  const spec = Object.entries(sceneSlots(m.scene, m.edition)).map(([id, s]) => ({
    slot: id,
    ...s,
    anchor: "center",
    format: "JPG/PNG/WebP",
    maxBytes: 2000000,
    stored: "WebP, sisi terpanjang 1024 px",
  }));
  const fixed = m.scene === "little" || m.scene === "pixel";
  return [
    "Buat variasi aset orisinal untuk RyneInvite.",
    ...(m.edition ? [signature[m.master].brief, "Sampul vertikal, pertahankan pusat judul di area x 20–80% dan y 15–54%. Buat setiap objek bergerak sebagai PNG transparan terpisah. Efek partikel dirender otomatis."] : []),
    ...(m.schema === 6
      ? [
          "Ornamen motion sinematik (PNG transparan manual, pertahankan pivot tengah dan komposisi): " +
            JSON.stringify(
              m.motionTracks?.map((t) => ({
                id: t.id,
                slot: t.slot,
                left: t.left,
                top: t.top,
                size: t.size,
                duration: t.duration,
                delay: t.delay,
                repeat: t.repeat,
                easing: t.easing,
                frames: t.frames,
              })),
            ),
        ]
      : []),
    ...(m.cinema
      ? [
          "Jaga ruang gerak dan titik fokus setiap bagian sesuai konfigurasi " +
            JSON.stringify(m.cinema.sections),
          "Kedalaman, rotasi, masker dan tujuan tombol tiap layer " +
            JSON.stringify(m.cinema.tracks),
        ]
      : []),
    "Master: " +
      (m.scene ?? m.master) +
      " · versi gerak " +
      MASTER_VERSION +
      " · paket " +
      m.master,
    "Tema baru: " + (theme.trim() || "[tema baru]"),
    "Gunakan lampiran aset master sebagai referensi komposisi. Ganti gaya, warna, foto, objek, dan ornamen sesuai tema. Pertahankan posisi dan skala relatif setiap objek.",
    "Jangan ubah jalur kamera, keyframe, parallax, durasi, urutan adegan, area aman teks, titik interaksi, dan fungsi undangan. Jangan cetak nama pelanggan, jadwal, tombol, QR, atau teks.",
    "Sampul dan latar bagian: gambar raster bersih dengan ruang teks, maksimum 2 MB per unggahan. Studio melakukan kompresi WebP.",
    ...(fixed
      ? [
          "Peta: persegi 1:1. Pertahankan jalur serta posisi interaksi master. Kaki karakter mengikuti bidang tanah yang sama. Jangan mengganti sprite atau collision lewat pack gambar ini.",
        ]
      : []),
    ...(spec.length
      ? ["Slot panorama terkunci:", JSON.stringify(spec, null, 2)]
      : []),
    "Output: berkas gambar masing-masing slot. Gunakan Replace Assets, tinjau di semua viewport, lalu simpan draf. Ekspor ZIP hanya bila perlu pindah perangkat. Tidak boleh menambah kode atau mengubah manifest gerak.",
    "Jika posisi, struktur, kamera atau mekanisme harus berubah, buat master baru melalui pengembangan kode dan versioning.",
  ].join("\n");
}
