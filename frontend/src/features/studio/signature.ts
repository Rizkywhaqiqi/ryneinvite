import { bundled } from "@/features/media/bundled";
import type { Template } from "@/types";
import { backdrop, type Scene } from "./models";

export type Edition = "signature-1";
type Art = { edition?: Edition; master?: Template["tier"]; scene?: Scene };

export const signature = {
  essential: {
    art: "ivory", style: "Minimalis",
    detail: "Cat air Italia, ranting zaitun dan kupu-kupu.",
    brief: "Kertas gading, lanskap vila Tuscan di sepertiga bawah, cabang zaitun di sudut. Pusat terang untuk tinta gelap.",
  },
  alive: {
    art: "pawiwahan", style: "Tradisional",
    detail: "Pendopo Jawa, untaian melati dan hujan kelopak.",
    brief: "Pendopo Jawa, ukiran emas dan kayu tua di tepi. Melati menggantung dari atas. Tengah gelap untuk huruf krem.",
  },
  story: {
    art: "garden", style: "Botani",
    detail: "Jelajahi taman saat senja di antara kunang-kunang.",
    brief: "Taman zamrud saat senja, gazebo bercahaya pada x 50% y 72%, jalan setapak ke bawah. Daun pakis di tepi. Biarkan ruang untuk kamera maju.",
  },
  beyond: {
    art: "manor", style: "Klasik",
    detail: "Ketuk jam, surat dan bunga di meja istana.",
    brief: "Istana biru malam, pintu berlapis emas pada x 50% y 68%, cahaya lilin di tepi. Buat properti jam, amplop dan vas terpisah dari gambar meja.",
  },
  infinity: {
    art: "island", style: "Modern",
    detail: "Jelajahi Pulau Melati dan buka misi undangan.",
    brief: "Pixel art senja, pulau terapung dan pendopo pada separuh bawah, langit biru tua di atas. Sampul dan peta permainan adalah berkas berbeda.",
  },
} as const;

export function masterArt(t: Art, thumbnail = false) {
  if (t.edition && t.master)
    return bundled("/covers/" + signature[t.master].art + (thumbnail ? "-thumb" : "") + ".webp");
  return backdrop(t.scene!);
}

export function filmArt(t: Art, slot: string) {
  if (t.edition && t.scene === "aurora-walk") return bundled("/covers/village.webp");
  const manor = t.edition && t.master === "beyond";
  return bundled(slot === "vista"
    ? manor ? "/covers/manor.webp" : "/covers/aurora-film.webp"
    : manor ? "/covers/desk.webp" : "/covers/aurora-camp.webp");
}

// IDs are stable through palette, timeline and name edits. User-uploaded art wins.
export function ornamentArt(t: Art, id: string, source: string) {
  if (!t.edition || !t.master) return;
  if (t.master === "beyond" && ["clock", "letter", "flower"].includes(source))
    return bundled("/covers/" + source + ".webp");
  if (source !== "art") return;
  if (id.startsWith("butterfly-")) return bundled("/covers/butterfly.webp");
  if (t.master === "essential" && id.startsWith("sprig-")) return bundled("/covers/olive.webp");
  if (t.master === "alive" && (id.startsWith("jasmine-") || id === "golden-leaf" || id === "petal"))
    return bundled("/covers/jasmine.webp");
  if (t.master === "story" && id.startsWith("fern-")) return bundled("/covers/fern.webp");
}
