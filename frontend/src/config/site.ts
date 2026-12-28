import type { Category, FeatureFlag, PackagePlan } from "@/types";

export const BRAND = {
  company: "PT RYNEPROJECT CREATIVE LABS",
  supportEmail: "ryneproject@gmail.com",
};
export const DEMO = {
  otpCode: "123456",
  customerEmail: "budi@demo.ryne.id",
  adminEmail: "admin@ryne.id",
};
const photo = (id: string) =>
  "https://images.unsplash.com/photo-" +
  id +
  "?auto=format&fit=crop&w=1200&q=80";
export const HERO_IMAGE = photo("1519741497674-611481863552");
export const COUPLE_IMAGE = photo("1606216794074-735e91aa2c92");
const party = photo("1530103862676-de8c9debad1d");
const event = photo("1505373877841-8d25f7d46678");
export const CATEGORIES: Category[] = [
  ["wedding", "Pernikahan", HERO_IMAGE],
  ["engagement", "Pertunangan", COUPLE_IMAGE],
  ["birthday", "Ulang Tahun", party],
  ["aqiqah", "Aqiqah", party],
  ["khitanan", "Khitanan", party],
  ["business", "Bisnis", event],
  ["formal", "Acara Resmi", event],
  ["education", "Pendidikan", event],
  ["religious", "Keagamaan", event],
  ["custom", "Acara Lainnya", party],
].map(([key, name, thumbnail], i) => ({
  id: "cat-" + key,
  slug: name.toLowerCase().replaceAll(" ", "-"),
  name,
  thumbnail,
  description: "Undangan untuk " + name.toLowerCase(),
  icon: i < 2 ? "Heart" : key==="birthday"?"Cake":key==="khitanan"?"MoonStar":"Calendar",
  status: "active",
  order: i + 1,
  schemaId: i < 2 ? "couple" : "organizer",
}));

export function refreshPlan(p: PackagePlan) {
  p.price =
    !p.launchEnd || Date.parse(p.launchEnd) > Date.now()
      ? p.launchPrice
      : p.regularPrice;
  p.features = [
    p.photoLimit + " foto galeri",
    p.qrLimit
      ? p.qrLimit.toLocaleString("id-ID") + " QR tamu"
      : "Tanpa QR check-in",
    "RSVP dan buku tamu",
    p.code === "essential" ? "Musik bawaan template" : "Musik bawaan dan upload lagu sendiri (direncanakan)",
    "Ryne Memories",
    ...(p.code !== "essential" ? ["Akses template seluruh paket sebelumnya"] : []),
    ...(p.entitlements.video ? ["Cerita, hadiah dan video"] : []),
  ];
  return p;
}

function plan(
  code: PackagePlan["code"],
  tagline: string,
  experience: string,
  launchPrice: number,
  regularPrice: number,
  photoLimit: number,
  qrLimit: number,
  order: number,
): PackagePlan {
  const extra = order >= 2;
  const p: PackagePlan = {
    id: "pkg-" + code,
    code,
    name: "Ryne " + code[0].toUpperCase() + code.slice(1),
    tagline,
    experience,
    launchPrice,
    regularPrice,
    launchEnd: "",
    price: launchPrice,
    photoLimit,
    qrLimit,
    storageMb: order * 40,
    order,
    revision: 1,
    commission: 5,
    voucherCap: 10,
    hpp: Math.round(launchPrice * 0.35),
    status: "active",
    highlighted: code === "alive",
    features: [],
    entitlements: {
      customization: true,
      maps: true,
      qr: qrLimit > 0,
      archive: true,
      story: extra,
      gift: extra,
      video: extra,
      music: true,
      rsvp: true,
      guestbook: true,
    },
  };
  try {
    const saved = JSON.parse(
      localStorage.getItem("ryne:plan:" + code) || "null",
    );
    if (saved?.code === code) Object.assign(p, saved);
  } catch {
    /* Browser storage is optional in demo mode. */
  }
  return refreshPlan(p);
}
export const PACKAGES = [
  plan(
    "essential",
    "Simply beautiful.",
    "Undangan elegan dengan sentuhan animasi yang memperindah setiap momen.",
    49000,
    69000,
    6,
    0,
    1,
  ),
  plan(
    "alive",
    "Bring your moments to life.",
    "Hidupkan undangan dengan gerakan sinematik dan efek kedalaman semi-3D.",
    99000,
    129000,
    8,
    0,
    2,
  ),
  plan(
    "story",
    "Every moment tells a story.",
    "Ceritakan perjalanan bahagia Anda melalui rangkaian adegan sinematik.",
    149000,
    189000,
    12,
    100,
    3,
  ),
  plan(
    "beyond",
    "More than an invitation.",
    "Undangan interaktif yang dapat dimainkan, dengan akses seluruh desain sinematik sebelumnya.",
    199000,
    249000,
    16,
    300,
    4,
  ),
  plan(
    "infinity",
    "An unforgettable experience.",
    "Jelajahi dunia undangan secara bebas (dalam pengembangan), atau pilih desain dari paket sebelumnya.",
    249000,
    299000,
    20,
    600,
    5,
  ),
];
export const STYLE_FILTERS = [
  "Semua",
  "Botani",
  "Klasik",
  "Modern",
  "Minimalis",
  "Tradisional",
];
export const COLOR_FILTERS = [
  ["#68765A", "Hijau"],
  ["#C9A24B", "Emas"],
  ["#20241F", "Arang"],
  ["#D8C5A9", "Krem"],
  ["#C46B7A", "Merah muda"],
  ["#41586B", "Biru"],
].map(([hex, label]) => ({ hex, label }));
export const DEFAULT_FEATURE_FLAGS: FeatureFlag[] = [
  "RSVP",
  "Buku tamu",
  "Referral",
].map((label) => ({
  key: label.toLowerCase().replaceAll(" ", "_"),
  label,
  description: "Pengaturan demo " + label,
  enabled: true,
  scope: "customer",
}));
export const FAQ_ITEMS = [
  {
    q: "Apakah paket Beyond dan Infinity bisa memakai desain biasa?",
    a: "Bisa. Paket lebih tinggi mencakup akses template paket sebelumnya. Kuota foto dan QR mengikuti paket yang dibeli, sedangkan pengalaman visual mengikuti desain yang dipilih.",
  },
  {
    q: "Bisa kirim ke grup dan dibuka berulang kali?",
    a: "Bisa. Bagikan tautan umum ke grup atau tautan pribadi ke tiap tamu. Membuka undangan tidak memakai kuota QR.",
  },
  {
    q: "Apa bedanya RSVP dan QR check-in?",
    a: "RSVP adalah konfirmasi rencana hadir. QR untuk mencatat kedatangan di lokasi, mulai dari Story. Satu QR bisa untuk satu keluarga. Jika empat orang datang dengan satu QR, kuota berkurang satu saat QR dibuat dan kehadiran tercatat empat orang. Memindai ulang tidak memakai kuota tambahan.",
  },
  {
    q: "Kalau kuota QR habis?",
    a: "Undangan tetap bisa dibuka dan QR lama tetap berlaku. Tambah 100 QR seharga Rp15.000 dari dashboard. Pengguna Essential dan Alive perlu naik ke Story terlebih dahulu.",
  },
  {
    q: "Apa saja yang bisa saya simpan?",
    a: "Semua paket menyertakan Ryne Memories. Unduh ZIP pribadi berisi salinan HTML ringkas, foto yang tersedia dan data tamu. Musik, interaksi dan formulir daring tidak disertakan.",
  },
  {
    q: "Bagaimana cara membuat undangan?",
    a: "Buka demo desain, coba nama dan tanggal, lalu masuk untuk menyimpan draf. Anda juga bisa memulai dari pilihan paket.",
  },
  {
    q: "Kapan undangan dapat dibagikan?",
    a: "Setelah pembayaran terkonfirmasi, buka menu Publikasi dan salin tautannya.",
  },
  {
    q: "Berapa lama masa aktifnya?",
    a: "180 hari sejak pertama kali diterbitkan. Menyimpan draf, membayar, mengedit, dan naik paket tidak mengurangi atau mengulang masa aktif.",
  },
  {
    q: "Bisakah saya mengganti paket?",
    a: "Sebelum pembayaran, pilih paket yang mendukung template Anda. Setelah lunas, Anda dapat naik paket dengan membayar selisih harga reguler. Masa aktif tetap sama.",
  },
  {
    q: "Di mana saya melihat kehadiran tamu?",
    a: "Buka Undangan Saya, pilih acara, lalu buka RSVP.",
  },
];
