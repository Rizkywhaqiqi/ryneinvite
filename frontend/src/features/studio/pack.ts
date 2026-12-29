import { strToU8, zipSync } from "fflate";
import { artwork, validate, type Manifest } from "./manifest";
import { checkRatio, type SceneAssets } from "./assetSpec";

const MAX = 32768;
const manifestLimit = (m: Manifest) => (m.schema === 6 ? MAX : 4096);
const limit = 2_000_000;
const decoder = new TextDecoder("utf-8", { fatal: true });
const reject = (): never => {
  throw Error(
    "ZIP tidak valid. Gunakan hasil Ekspor ZIP Studio tanpa mengubah struktur atau menambah berkas.",
  );
};
function crc(bytes: Uint8Array) {
  let n = -1;
  for (const b of bytes) {
    n ^= b;
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  }
  return ~n >>> 0;
}
async function digest(data: Uint8Array<ArrayBuffer>) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
function assets(m: Manifest) {
  return new Set(
    [
      m.asset,
      ...Object.values(m.layers ?? {}).map((x) => x.asset),
      ...Object.values(m.sceneAssets ?? {}),
      ...(m.motionTracks ?? []).map((t) => t.asset),
    ].filter(Boolean),
  );
}
export async function exportPack(source: Manifest) {
  const m = structuredClone(validate(source));
  const files: Record<string, Uint8Array> = {};
  const hashes = new Map<string, string>();
  for (const id of assets(m)) {
    const uri = artwork(id)!;
    if (!uri.startsWith("data:image/webp;base64,"))
      throw Error("Unggah ulang aset di browser yang mendukung WebP.");
    const bytes = Uint8Array.from(atob(uri.split(",")[1]), (c) =>
      c.charCodeAt(0),
    );
    const hash = await digest(bytes);
    files["assets/" + hash + ".webp"] = bytes;
    hashes.set(id, hash);
  }
  if (Object.keys(files).length > 14)
    throw Error("ZIP memuat maksimal 14 gambar berbeda.");
  const replace = (id: string) => hashes.get(id) ?? id;
  m.asset = replace(m.asset);
  for (const t of m.motionTracks ?? []) t.asset = replace(t.asset);
  for (const k of Object.keys(m.sceneAssets ?? {}) as (keyof SceneAssets)[])
    m.sceneAssets![k] = replace(m.sceneAssets![k]!);
  for (const layer of Object.values(m.layers ?? {}))
    layer.asset = replace(layer.asset);
  files["manifest.json"] = strToU8(JSON.stringify(m));
  if (files["manifest.json"].length > manifestLimit(m))
    throw Error("Manifest melebihi batas ukuran.");
  const zip = zipSync(files, { level: 0 });
  if (zip.length > limit)
    throw Error(
      "ZIP melebihi 2 MB. Gunakan lebih sedikit gambar atau perkecil ukurannya.",
    );
  return new Blob([new Uint8Array(zip)], { type: "application/zip" });
}

// Accept only the Studio's bounded, single-volume STORE format. Never inflate
// based on sizes from a third party, or write entry paths to a filesystem.
function readStored(buf: ArrayBuffer) {
  const view = new DataView(buf),
    u16 = (i: number) => view.getUint16(i, true),
    u32 = (i: number) => view.getUint32(i, true);
  const end = buf.byteLength - 22;
  if (
    end < 0 ||
    u32(end) !== 0x06054b50 ||
    u32(end + 4) ||
    u16(end + 20) ||
    u16(end + 8) !== u16(end + 10) ||
    u16(end + 8) > 15
  )
    reject();
  let dir = u32(end + 16),
    off = 0;
  if (dir + u32(end + 12) !== end) reject();
  const entries = new Map<string, Uint8Array<ArrayBuffer>>();
  for (let i = 0; i < u16(end + 8); i++) {
    if (
      dir + 46 > end ||
      off + 30 > dir ||
      u32(dir) !== 0x02014b50 ||
      u32(off) !== 0x04034b50 ||
      u32(off + 6) ||
      u32(dir + 8) ||
      u32(dir + 42) !== off
    )
      reject();
    const n = u16(dir + 28),
      len = u32(dir + 24),
      start = off + 30 + n;
    if (
      !n ||
      n > 90 ||
      n !== u16(off + 26) ||
      u16(off + 28) ||
      u32(dir + 30) ||
      u16(dir + 34) ||
      [u32(off + 18), u32(off + 22), u32(dir + 20)].some((v) => v !== len) ||
      start + len > u32(end + 16)
    )
      reject();
    const path = decoder.decode(new Uint8Array(buf, off + 30, n));
    if (
      path !== decoder.decode(new Uint8Array(buf, dir + 46, n)) ||
      entries.has(path) ||
      !(path === "manifest.json"
        ? len <= MAX
        : /^assets\/[a-f0-9]{64}\.webp$/.test(path) && len <= 300000)
    )
      reject();
    const data = new Uint8Array(buf, start, len);
    if (crc(data) !== u32(dir + 16) || u32(off + 14) !== u32(dir + 16))
      reject();
    entries.set(path, data);
    off = start + len;
    dir += 46 + n;
  }
  if (dir !== end || off !== u32(end + 16) || !entries.has("manifest.json"))
    reject();
  return entries;
}
export async function importPack(file: File) {
  if (file.size > limit) throw Error("Ukuran ZIP maksimum 2 MB.");
  if (file.name.toLowerCase().endsWith(".json")) {
    if (file.size > MAX) throw Error("Manifest melebihi batas ukuran.");
    const m = validate(JSON.parse(await file.text()));
    if (file.size > manifestLimit(m)) reject();
    return m;
  }
  const entries = readStored(await file.arrayBuffer());
  const m = validate(
    JSON.parse(decoder.decode(entries.get("manifest.json"))),
    (id) => entries.has("assets/" + id + ".webp"),
  );
  if (entries.get("manifest.json")!.length > manifestLimit(m)) reject();
  const ids = assets(m);
  if (entries.size !== ids.size + 1) reject();
  const staged = new Map<string, string>();
  for (const id of ids) {
    const bytes = entries.get("assets/" + id + ".webp")!;
    if (
      (await digest(bytes)) !== id ||
      bytes.length < 30 ||
      decoder.decode(bytes.slice(0, 4)) !== "RIFF" ||
      decoder.decode(bytes.slice(8, 12)) !== "WEBP" ||
      new DataView(bytes.buffer, bytes.byteOffset).getUint32(4, true) + 8 !==
        bytes.length
    )
      reject();
    const img = await createImageBitmap(
      new Blob([bytes], { type: "image/webp" }),
    );
    const valid = Math.max(img.width, img.height) <= 1024;
    try {
      if (m.schema === 5 && m.scene === "little" && m.layers?.map?.asset === id)
        checkRatio("map", img.width, img.height);
      for (const [key, value] of Object.entries(m.sceneAssets ?? {}))
        if (value === id)
          checkRatio(key as keyof SceneAssets, img.width, img.height, m.edition);
    } finally {
      img.close();
    }
    if (!valid) reject();
    const chunks = [];
    for (let i = 0; i < bytes.length; i += 8192)
      chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
    if (!artwork(id))
      staged.set(
        "ryne:art:" + id,
        "data:image/webp;base64," + btoa(chunks.join("")),
      );
  }
  const added: string[] = [];
  try {
    for (const [k, v] of staged) {
      localStorage.setItem(k, v);
      added.push(k);
    }
    return validate(m);
  } catch (error) {
    for (const k of added) localStorage.removeItem(k);
    throw error;
  }
}
