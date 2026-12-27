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
  icon: i < 2 ? "Heart" : "Calendar",
  status: "active",
  order: i + 1,
  schemaId: i < 2 ? "couple" : "organizer",
}));

// Demo limits and referral discounts are provisional pending business confirmation.
function plan(
  code: PackagePlan["code"],
  name: string,
  price: number,
  activePeriodMonths: number,
  photoLimit: number,
  storageMb: number,
  order: number,
): PackagePlan {
  const extra = code !== "basic";
  return {
    id: "pkg-" + code,
    code,
    name,
    price,
    activePeriodMonths,
    photoLimit,
    storageMb,
    order,
    referralPrice: price * 0.95,
    status: "active",
    highlighted: code === "premium",
    features: [
      photoLimit + " foto galeri",
      "RSVP dan buku tamu", ...(code==="exclusive"?["Terima beres"]:[]),
      ...(extra ? ["Cerita, hadiah, dan video","QR check-in dan Ryne Memories","Tanpa watermark"] : []),
    ],
    entitlements: {
      customization:true,maps:true,qr:extra,archive:extra,story: extra,
      gift: extra,
      video: extra,
      music: true,
      rsvp: true,
      guestbook: true,
    },
  };
}
export const PACKAGES = [
  plan("basic", "Basic", 89000, 6, 15, 40, 1),
  plan("premium", "Premium", 149000, 12, 30, 100, 2),
  plan("exclusive", "Exclusive", 249000, 24, 50, 200, 3),
];
try {for(const p of PACKAGES){const v=JSON.parse(localStorage.getItem("ryne:plan:"+p.code)??"null");if(v?.code===p.code)Object.assign(p,v)}}catch{}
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
    q: "Bagaimana cara membuat undangan?",
    a: "Pilih paket, jenis acara dan template. Isi detail acara lalu periksa pratinjau.",
  },
  {
    q: "Kapan undangan dapat dibagikan?",
    a: "Setelah pembayaran terkonfirmasi, buka menu Publikasi dan salin tautannya.",
  },
  {
    q: "Berapa lama masa aktifnya?",
    a: "Masa aktif mengikuti pilihan saat checkout dan dihitung sejak pembayaran pertama.",
  },
  {
    q: "Bisakah saya mengganti paket?",
    a: "Sebelum pembayaran, pilih paket yang mendukung template Anda. Setelah lunas, Anda dapat naik paket dengan membayar selisih harga.",
  },
  {
    q: "Di mana saya melihat kehadiran tamu?",
    a: "Buka Undangan Saya, pilih acara, lalu buka RSVP.",
  },
];
