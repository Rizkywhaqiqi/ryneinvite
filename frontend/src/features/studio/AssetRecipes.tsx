import { useState } from "react";
import { sceneSlots } from "./assetSpec";
import { artwork, upload, type Manifest } from "./manifest";
import { backdrop, emptyLayer } from "./models";
import { filmArt, masterArt, ornamentArt, signature } from "./signature";

type Recipe = { id: string; url: string; prompt: string; track?: string; slot?: "map" | "vista" | "panorama" };

function assetRecipes(m: Manifest, theme: string): Recipe[] {
  const art = signature[m.master];
  const common = [
    "Buat satu aset orisinal untuk undangan digital bertema " + (theme.trim() || m.name) + ".",
    "Ikuti komposisi referensi terlampir. Sesuaikan objek, warna dan bahan dengan tema baru.",
    "Tanpa tulisan, monogram, nama orang, tombol, QR, partikel atau tanda air. Maksimal 2 MB.",
  ].join(" ");
  const recipes: Recipe[] = [{
    id: "Sampul", url: artwork(m.asset) || masterArt(m),
    prompt: common + " Ilustrasi vertikal penuh hingga tepi. " + art.brief +
      " Sisakan ruang bersih dan kontras untuk teks pada 20–80% lebar dan 15–54% tinggi. Jangan sertakan ornamen yang akan dianimasikan terpisah.",
  }];
  if (m.scene === "little") recipes.push({
    id: "Peta", slot: "map", url: artwork(m.layers?.map?.asset) || backdrop("little"),
    prompt: common + " Peta persegi 1024 × 1024, perspektif dari atas. Jiplak hanya geometri jalan dan batas rintangan referensi secara presisi, termasuk jembatan, tepian air dan titik tujuan. Tanpa karakter, penanda atau ikon.",
  });
  for (const [key, spec] of Object.entries(sceneSlots(m.scene, m.edition))) {
    recipes.push({ id: spec.label, slot: key as "vista" | "panorama", url: artwork(m.sceneAssets?.[key as "vista" | "panorama"]) || filmArt(m, key),
      prompt: common + " " + spec.width + " × " + spec.height + " piksel. " + spec.description });
  }
  for (const t of m.motionTracks ?? []) {
    const style = m.cinema?.tracks[t.id];
    if (style?.hidden || style?.source === "photo") continue;
    const url = artwork(t.asset) || ornamentArt(m, t.id, style?.source ?? "art");
    if (!url) continue;
    recipes.push({ id: t.id, track: t.id, url,
      prompt: common + " Satu objek " + t.id + " dalam PNG transparan. Pertahankan orientasi, skala, rasio dan titik putar tengah seperti referensi. Tidak terpotong, sisakan margin 5%. Objek dipasang pada bagian " + t.slot + ", pusat x " + t.left + "% y " + t.top + "%, lebar " + t.size + "% dari bingkai. Buat gambar objek saja." });
  }
  return recipes;
}

export function AssetRecipes({ design, theme, change, perform }: {
  design: Manifest; theme: string; change: (patch: Partial<Manifest>) => void;
  perform: (fn: () => Promise<void>) => void;
}) {
  const [slot, select] = useState("");
  const [copied, setCopied] = useState("");
  const items = assetRecipes(design, theme);
  const item = items.find(i => i.id === slot) ?? items[0];
  return <div className="mt-3 grid gap-2 rounded-lg border bg-muted/40 p-3 text-xs" data-testid="asset-recipes">
    <label>Gambar yang ingin dibuat
      <select className="mt-1 block w-full rounded border bg-background p-2" value={item.id} onChange={e => select(e.target.value)}>
        {items.map(i => <option key={i.id}>{i.id}</option>)}
      </select>
    </label>
    <img className="h-32 w-full rounded bg-black/10 object-contain" alt={"Referensi " + item.id} src={item.url} />
    <a className="underline" href={item.url} download={item.id + ".webp"}>Unduh gambar referensi</a>
    <textarea className="w-full rounded border bg-background p-2" rows={5} readOnly aria-label="Prompt satu gambar" value={item.prompt} onFocus={e => e.target.select()} />
    <button type="button" className="rounded border bg-background p-2" onClick={() => perform(async () => {
      await navigator.clipboard.writeText(item.prompt);
      setCopied(item.prompt);
    })}>{copied === item.prompt ? "Prompt disalin" : "Salin prompt gambar"}</button>
    <p>Lampirkan referensi dan prompt di generator gambar pilihanmu. Unggah hasilnya untuk memakai gerakan yang sama.</p>
    <label className="cursor-pointer rounded border bg-background p-2 text-center focus-within:ring-2">
      {item.track ? "Ganti objek ini" : "Ganti gambar terpilih"}
      <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) perform(async () => {
          const asset = await upload(file, item.slot, design.edition);
          if (item.slot === "map") {
            change({ layers: { ...design.layers, map: { ...emptyLayer, asset } } });
            return;
          }
          if (item.slot) {
            change({ sceneAssets: { ...design.sceneAssets, [item.slot]: asset } });
            return;
          }
          if (!item.track) {
            change({ asset });
            return;
          }
          const id = item.track;
          const cinema = structuredClone(design.cinema!);
          if (cinema.tracks[id]) cinema.tracks[id].source = "art";
          change({ cinema, motionTracks: design.motionTracks!.map(t => t.id === id ? { ...t, asset } : t) });
        });
      }}/>
    </label>
  </div>;
}
