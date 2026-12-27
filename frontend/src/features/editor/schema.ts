// Schema-driven editor definition. Every editor module is data, not a bespoke form —
// future templates/categories can ship their own schema via API without new components.
export type FieldType =
  | "text" | "textarea" | "richtext" | "number" | "date" | "time" | "timezone" | "select" | "multiselect"
  | "radio" | "checkbox" | "toggle" | "color" | "font" | "url" | "image" | "gallery" | "video" | "audio"
  | "repeat" | "sortable";

export interface FieldDef {
  path: string; // dot path inside InvitationContent (relative to item for repeat children)
  label: string;
  type: FieldType;
  help?: string;
  placeholder?: string;
  required?: boolean;
  max?: number;
  options?: { value: string; label: string }[];
  fields?: FieldDef[]; // repeat children
  itemLabel?: string;
  newItem?: () => Record<string, unknown>;
  showIf?: (c: Record<string, unknown>) => boolean;
}

export interface SectionDef {
  id: string;
  title: string;
  group: "content" | "design" | "settings";
  description?: string;
  fields: FieldDef[];
  notice?: string;
}

const rid = () => Math.random().toString(36).slice(2, 9);
const TZ = [
  { value: "Asia/Jakarta", label: "WIB (Asia/Jakarta)" },
  { value: "Asia/Makassar", label: "WITA (Asia/Makassar)" },
  { value: "Asia/Jayapura", label: "WIT (Asia/Jayapura)" },
];
const BANKS = ["BCA", "Mandiri", "BRI", "BNI", "BSI", "CIMB Niaga", "Permata", "GoPay", "OVO", "DANA"].map((b) => ({ value: b, label: b }));
const FONTS = ["Playfair Display", "DM Sans", "Georgia", "Lora"].map((f) => ({ value: f, label: f }));
const isCouple = (c: Record<string, unknown>) => (c.organizer as { mode: string }).mode === "couple";

export const SECTION_LABELS: Record<string, string> = {
  opening: "Salam pembuka", couple: "Profil mempelai/penyelenggara", schedule: "Jadwal & lokasi", countdown: "Hitung mundur",
  story: "Kisah perjalanan", gallery: "Galeri & video", quote: "Kutipan", dresscode: "Dress code", rsvp: "RSVP",
  gift: "Amplop digital", contact: "Kontak", closing: "Penutup",
};

export const EDITOR_SCHEMA: SectionDef[] = [
  { id: "cover", title: "Sampul & judul", group: "content", fields: [
    { path: "cover.title", label: "Judul acara", type: "text", required: true, max: 80 },
    { path: "cover.subtitle", label: "Subjudul", type: "text", max: 140 },
    { path: "cover.image", label: "Foto sampul", type: "image" },
    { path: "guestLabel", label: "Sapaan tamu", type: "text", help: "Tampil di atas nama tamu pada sampul." },
  ] },
  { id: "opening", title: "Salam pembuka", group: "content", fields: [
    { path: "opening.greeting", label: "Salam", type: "text" },
    { path: "opening.quote", label: "Pesan pembuka / kutipan", type: "richtext", max: 600, help: "Format terbatas: teks biasa dan baris baru." },
  ] },
  { id: "couple", title: "Mempelai / penyelenggara", group: "content", fields: [
    { path: "organizer.mode", label: "Jenis profil", type: "radio", options: [{ value: "couple", label: "Pasangan" }, { value: "organizer", label: "Penyelenggara" }] },
    { path: "organizer.groom.name", label: "Nama mempelai pria", type: "text", showIf: isCouple },
    { path: "organizer.groom.parents", label: "Orang tua mempelai pria", type: "text", showIf: isCouple },
    { path: "organizer.groom.photo", label: "Foto mempelai pria", type: "image", showIf: isCouple },
    { path: "organizer.bride.name", label: "Nama mempelai wanita", type: "text", showIf: isCouple },
    { path: "organizer.bride.parents", label: "Orang tua mempelai wanita", type: "text", showIf: isCouple },
    { path: "organizer.bride.photo", label: "Foto mempelai wanita", type: "image", showIf: isCouple },
    { path: "organizer.organizerName", label: "Nama penyelenggara", type: "text", showIf: (c) => !isCouple(c) },
    { path: "organizer.organizerDesc", label: "Deskripsi", type: "textarea", showIf: (c) => !isCouple(c) },
  ] },
  { id: "schedule", title: "Jadwal, lokasi & peta", group: "content", fields: [
    { path: "schedules", label: "Jadwal acara", type: "repeat", itemLabel: "Acara", newItem: () => ({ id: rid(), title: "Acara baru", date: "", startTime: "10:00", endTime: "12:00", venueName: "", address: "", mapsUrl: "", timezone: "Asia/Jakarta" }), fields: [
      { path: "title", label: "Nama acara", type: "text", required: true },
      { path: "date", label: "Tanggal", type: "date" },
      { path: "startTime", label: "Mulai", type: "time" },
      { path: "endTime", label: "Selesai", type: "time" },
      { path: "timezone", label: "Zona waktu", type: "timezone", options: TZ },
      { path: "venueName", label: "Nama tempat", type: "text" },
      { path: "address", label: "Alamat", type: "textarea" },
      { path: "mapsUrl", label: "Tautan Google Maps", type: "url", placeholder: "https://maps.google.com/..." },
    ] },
    { path: "countdownEnabled", label: "Tampilkan hitung mundur", type: "toggle" },
  ] },
  { id: "gallery", title: "Galeri & video", group: "content", fields: [
    { path: "gallery", label: "Foto galeri", type: "gallery" },
    { path: "videoUrl", label: "Tautan video YouTube", type: "video", placeholder: "https://youtube.com/watch?v=..." },
  ] },
  { id: "music", title: "Musik latar", group: "content", fields: [
    { path: "music.enabled", label: "Aktifkan musik", type: "toggle", help: "Musik hanya diputar setelah tamu menekan tombol putar." },
    { path: "music.title", label: "Judul lagu", type: "text" },
    { path: "music.url", label: "File audio", type: "audio" },
  ] },
  { id: "story", title: "Kisah / timeline", group: "content", fields: [
    { path: "story.enabled", label: "Tampilkan kisah", type: "toggle" },
    { path: "story.items", label: "Momen", type: "repeat", itemLabel: "Momen", newItem: () => ({ id: rid(), date: "", title: "Momen baru", text: "", image: "" }), fields: [
      { path: "date", label: "Waktu", type: "text", placeholder: "Maret 2022" },
      { path: "title", label: "Judul", type: "text" },
      { path: "text", label: "Cerita", type: "textarea" },
    ] },
  ] },
  { id: "dresscode", title: "Dress code", group: "content", fields: [
    { path: "dressCode.enabled", label: "Tampilkan dress code", type: "toggle" },
    { path: "dressCode.text", label: "Keterangan", type: "text" },
  ] },
  { id: "gift", title: "Amplop digital & kado", group: "content", notice: "Informasi hadiah yang diaktifkan akan terlihat oleh semua pengunjung undangan. RyneInvite tidak memproses transfer hadiah.", fields: [
    { path: "gift.enabled", label: "Aktifkan amplop digital", type: "toggle" },
    { path: "gift.accounts", label: "Rekening", type: "repeat", itemLabel: "Rekening", newItem: () => ({ id: rid(), bank: "BCA", holder: "", number: "", note: "", hidden: false }), fields: [
      { path: "bank", label: "Bank / e-wallet", type: "select", options: BANKS },
      { path: "holder", label: "Atas nama", type: "text", required: true },
      { path: "number", label: "Nomor rekening", type: "text", required: true },
      { path: "note", label: "Keterangan", type: "text" },
      { path: "hidden", label: "Sembunyikan entri ini", type: "checkbox" },
    ] },
    { path: "gift.addresses", label: "Alamat kirim kado", type: "repeat", itemLabel: "Alamat", newItem: () => ({ id: rid(), recipient: "", address: "", phone: "", note: "", hidden: false }), fields: [
      { path: "recipient", label: "Penerima", type: "text", required: true },
      { path: "address", label: "Alamat", type: "textarea", required: true },
      { path: "phone", label: "Telepon (opsional)", type: "text" },
      { path: "note", label: "Catatan", type: "text" },
      { path: "hidden", label: "Sembunyikan entri ini", type: "checkbox" },
    ] },
  ] },
  { id: "contact", title: "Kontak", group: "content", fields: [
    { path: "contact.enabled", label: "Tampilkan kontak", type: "toggle" },
    { path: "contact.phone", label: "Telepon / WhatsApp", type: "text" },
    { path: "contact.email", label: "Email", type: "text" },
  ] },
  { id: "closing", title: "Penutup", group: "content", fields: [
    { path: "closing.message", label: "Pesan penutup", type: "richtext", max: 500 },
  ] },
  { id: "design", title: "Warna & tipografi", group: "design", fields: [
    { path: "theme.palette", label: "Palet dasar", type: "select", options: [{ value: "sage", label: "Sage botani" }, { value: "royal", label: "Royal gelap" }, { value: "editorial", label: "Editorial terang" }] },
    { path: "theme.accent", label: "Warna aksen", type: "color" },
    { path: "theme.fontHeading", label: "Font judul", type: "font", options: FONTS },
    { path: "theme.fontBody", label: "Font isi", type: "font", options: FONTS },
  ] },
  { id: "sections", title: "Urutan & visibilitas bagian", group: "design", fields: [
    { path: "sectionsOrder", label: "Urutan bagian", type: "sortable", help: "Geser naik/turun, atau sembunyikan bagian tertentu." },
    { path: "hiddenSections", label: "Bagian disembunyikan", type: "multiselect", options: Object.entries(SECTION_LABELS).map(([value, label]) => ({ value, label })) },
  ] },
  { id: "rsvp", title: "RSVP", group: "settings", fields: [
    { path: "rsvp.enabled", label: "Aktifkan RSVP", type: "toggle" },
    { path: "rsvp.deadline", label: "Batas konfirmasi", type: "date" },
    { path: "rsvp.quota", label: "Kuota kehadiran (0 = tanpa batas)", type: "number" },
    { path: "rsvp.multiEvent", label: "Tamu memilih acara yang dihadiri", type: "checkbox" },
    { path: "rsvp.allowEdit", label: "Izinkan tamu mengubah respons", type: "checkbox" },
  ] },
  { id: "guestbook", title: "Buku tamu", group: "settings", fields: [
    { path: "guestbook.enabled", label: "Aktifkan buku tamu", type: "toggle" },
  ] },
];

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string, unknown>)[k]), obj);
}

// Immutable set — only clones the branch that changes so memoized sections keep identity.
export function setPath<T>(obj: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split(".");
  const src = obj as Record<string, unknown>;
  const next = Array.isArray(obj) ? ([...(obj as unknown[])] as unknown as Record<string, unknown>) : { ...src };
  next[head] = rest.length ? setPath(src[head], rest.join("."), value) : value;
  return next as T;
}
