import type {
  AuditLog, Coupon, FeatureFlag, Guest, GuestbookEntry, GiftAccount, GiftAddress,
  Invitation, InvitationContent, Order, Payment, Promotion, Campaign,
  ReferralRecord, RsvpEntry, StoryItem, Template, User, Withdrawal, ContentBlock, EventSchedule,
} from "@/types";
import { PACKAGES, DEFAULT_FEATURE_FLAGS, COUPLE_IMAGE } from "@/config/site";

const DAY = 24 * 60 * 60 * 1000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString();
const dateOnly = (offsetDays: number) => iso(offsetDays).slice(0, 10);

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000).toString(36)}`;
}

export function defaultContent(): InvitationContent {
  const sch: EventSchedule = {
    id: "sch-1", title: "Akad Nikah", date: "", startTime: "08:00", endTime: "10:00",
    venueName: "", address: "", mapsUrl: "", timezone: "Asia/Jakarta",
  };
  return {
    cover: {
      title: "Undangan Pernikahan",
      subtitle: "Dengan penuh sukacita kami mengundang Anda untuk hadir di hari bahagia kami",
      image: COUPLE_IMAGE,
    },
    guestLabel: "Kepada Yth. Bapak/Ibu/Saudara/i",
    opening: {
      greeting: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
      quote:
        "Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. (QS. Ar-Rum: 21)",
    },
    organizer: {
      mode: "couple",
      bride: { name: "", parents: "", instagram: "", photo: "" },
      groom: { name: "", parents: "", instagram: "", photo: "" },
      organizerName: "",
      organizerDesc: "",
    },
    schedules: [sch],
    countdownEnabled: true,
    gallery: [],
    videoUrl: "",
    music: { enabled: true, title: "", url: "" },
    story: { enabled: false, items: [] },
    quote: { enabled: "" },
    dressCode: { enabled: false, text: "" },
    rsvp: { enabled: true, deadline: "", quota: 0, allowEdit: false, multiEvent: false },
    guestbook: { enabled: true },
    gift: { enabled: false, accounts: [], addresses: [] },
    contact: { enabled: false, phone: "", email: "" },
    closing: {
      message:
        "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu.",
    },
    theme: { palette: "sage", fontHeading: "Playfair Display", fontBody: "DM Sans", accent: "#68765A" },
    sectionsOrder: ["cover", "opening", "couple", "schedule", "countdown", "story", "gallery", "quote", "dresscode", "rsvp", "gift", "contact", "closing"],
    hiddenSections: [],
  };
}

const IMG = {
  g1: "https://images.unsplash.com/photo-1519741497674-611481863552?crop=entropy&cs=srgb&fm=jpg&q=80",
  g2: "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?crop=entropy&cs=srgb&fm=jpg&q=80",
  g3: "https://images.unsplash.com/photo-1591604466107-ec97de577aff?crop=entropy&cs=srgb&fm=jpg&q=80",
  g4: "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?crop=entropy&cs=srgb&fm=jpg&q=80",
  g5: "https://images.unsplash.com/photo-1537633552985-df8429e8048b?crop=entropy&cs=srgb&fm=jpg&q=80",
  g6: "https://images.unsplash.com/photo-1478146896981-b80fe463b330?crop=entropy&cs=srgb&fm=jpg&q=80",
  party: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?crop=entropy&cs=srgb&fm=jpg&q=80",
  biz: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?crop=entropy&cs=srgb&fm=jpg&q=80",
};

const AUDIO = "";

export interface StoreData {
  meta: { nextId: number; signatureCollection?: 1 };
  users: User[];
  templates: Template[];
  invitations: Invitation[];
  guests: Guest[];
  rsvps: RsvpEntry[];
  guestbook: GuestbookEntry[];
  orders: Order[];
  payments: Payment[];
  referrals: ReferralRecord[];
  withdrawals: Withdrawal[];
  coupons: Coupon[];
  promotions: Promotion[];
  campaigns: Campaign[];
  auditLogs: AuditLog[];
  featureFlags: FeatureFlag[];
  content: ContentBlock[];
  bankAccounts: { id: string; userId: string; bankName: string; accountNumber: string; accountHolder: string }[];
}


const U = (id: string) => `https://images.unsplash.com/photo-${id}?crop=entropy&cs=srgb&fm=jpg&q=80`;
const PX = (id: string) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb`;
// Additional wedding templates spread across tiers: simplest → Essential, most luxurious → Infinity.
const WEDDING_EXTRA: [string, string, string, Template["tier"], Template["themeId"], string, string[], string, number, boolean][] = [
  ["tpl-linen", "linen-sederhana", "Linen Sederhana", "essential", "editorial", "Minimalis", ["#D8C5A9", "#FAF8F3"], U("1732649124686-3bab54f79aa3"), 12, false],
  ["tpl-putih", "putih-klasik", "Putih Klasik", "essential", "editorial", "Klasik", ["#20241F", "#FAF8F3"], U("1758825178518-ca48833a6c57"), 40, false],
  ["tpl-taman", "taman-hijau", "Taman Hijau", "essential", "sage", "Botani", ["#68765A", "#F4F3EC"], PX("11650086"), 55, false],
  ["tpl-senja", "senja-romantis", "Senja Romantis", "story", "sage", "Modern", ["#C46B7A", "#FDF3F4"], U("1632528011905-54e2464961f4"), 20, false],
  ["tpl-kebun", "kebun-raya", "Kebun Raya", "alive", "sage", "Botani", ["#2F5D50", "#F4EFE2"], U("1561593367-66c79c2294e6"), 75, false],
  ["tpl-kristal", "kristal-ballroom", "Kristal Ballroom", "alive", "royal", "Klasik", ["#41586B", "#F2F5F7"], U("1502635385003-ee1e6a1a742d"), 95, false],
  ["tpl-gala", "gala-emas", "Gala Emas", "beyond", "royal", "Klasik", ["#C9A24B", "#1E1B16"], U("1519225421980-715cb0215aed"), 8, true],
  ["tpl-keraton", "lilin-keraton", "Lilin Keraton", "infinity", "royal", "Tradisional", ["#B08A4F", "#1E1B16"], PX("10970554"), 130, false],
];

export function buildSeed(): StoreData {
  const users: User[] = [
    { id: "usr-001", email: "budi@demo.ryne.id", name: "Budi Santoso", role: "customer", phone: "+62 812-1111-0001", status: "active", createdAt: iso(-120), commissionRate: 10, referralCode: "RYNE-BUDI", referredByCode: null, adminNotes: "Pelanggan awal, sangat aktif berbagi tautan referral." },
    { id: "usr-002", email: "admin@ryne.id", name: "Ryne Admin", role: "admin", phone: "-", status: "active", createdAt: iso(-400), commissionRate: 0, referralCode: "RYNE-ADMIN", referredByCode: null, adminNotes: "" },
    { id: "usr-003", email: "siti.rahma@example.com", name: "Siti Rahma", role: "customer", phone: "+62 812-1111-0002", status: "active", createdAt: iso(-95), commissionRate: 15, referralCode: "RYNE-SITI", referredByCode: "RYNE-BUDI", adminNotes: "" },
    { id: "usr-004", email: "andi.wijaya@example.com", name: "Andi Wijaya", role: "customer", phone: "+62 812-1111-0003", status: "active", createdAt: iso(-80), commissionRate: 5, referralCode: "RYNE-ANDI", referredByCode: null, adminNotes: "" },
    { id: "usr-005", email: "maya.putri@example.com", name: "Maya Putri", role: "customer", phone: "+62 812-1111-0004", status: "active", createdAt: iso(-60), commissionRate: 10, referralCode: "RYNE-MAYA", referredByCode: "RYNE-BUDI", adminNotes: "" },
    { id: "usr-006", email: "rizky.pratama@example.com", name: "Rizky Pratama", role: "customer", phone: "+62 812-1111-0005", status: "active", createdAt: iso(-30), commissionRate: 10, referralCode: "RYNE-RIZKY", referredByCode: null, adminNotes: "" },
    { id: "usr-007", email: "fajar.nugroho@example.com", name: "Fajar Nugroho", role: "customer", phone: "+62 812-1111-0006", status: "suspended", createdAt: iso(-55), commissionRate: 5, referralCode: "RYNE-FAJAR", referredByCode: null, adminNotes: "Ditangguhkan sementara karena indikasi self-referral." },
    { id: "usr-008", email: "dewi.lestari@example.com", name: "Dewi Lestari", role: "customer", phone: "+62 812-1111-0007", status: "active", createdAt: iso(-20), commissionRate: 20, referralCode: "RYNE-DEWI", referredByCode: "RYNE-SITI", adminNotes: "Rate dinaikkan untuk kampanye Wedding Season." },
    { id: "usr-009", email: "galih.saputra@example.com", name: "Galih Saputra", role: "customer", phone: "+62 812-1111-0008", status: "active", createdAt: iso(-12), commissionRate: 10, referralCode: "RYNE-GALIH", referredByCode: "RYNE-MAYA", adminNotes: "" },
    { id: "usr-010", email: "rina.kusuma@example.com", name: "Rina Kusuma", role: "customer", phone: "+62 812-1111-0009", status: "active", createdAt: iso(-6), commissionRate: 10, referralCode: "RYNE-RINA", referredByCode: null, adminNotes: "" },
  ];

  const templates: Template[] = [
    {
      id: "tpl-botanical", slug: "botanical-elegance", name: "Botanical Elegance", version: "1.2.0",
      categoryIds: ["cat-wedding", "cat-engagement"],
      thumbnail: "https://images.unsplash.com/photo-1721176487015-5408ae0e9bc2?crop=entropy&cs=srgb&fm=jpg&q=80",
      style: "Botani", palette: ["#68765A", "#F4F3EC"], tier: "alive", featured: true, isNew: false,
      status: "published", capabilities: ["music", "video", "story", "rsvp", "guestbook", "gift"],
      themeId: "sage", createdAt: iso(-200),
      defaultContent: { theme: { palette: "sage", fontHeading: "Playfair Display", fontBody: "DM Sans", accent: "#68765A" } },
    },
    {
      id: "tpl-royal", slug: "royal-heritage", name: "Royal Heritage", version: "1.0.3",
      categoryIds: ["cat-wedding"],
      thumbnail: "https://images.unsplash.com/photo-1667353931393-7cf46f3d0649?crop=entropy&cs=srgb&fm=jpg&q=80",
      style: "Klasik", palette: ["#C9A24B", "#1E1B16"], tier: "infinity", featured: true, isNew: false,
      status: "published", capabilities: ["music", "video", "story", "rsvp", "guestbook", "gift"],
      themeId: "royal", createdAt: iso(-180),
      defaultContent: { theme: { palette: "royal", fontHeading: "Playfair Display", fontBody: "DM Sans", accent: "#C9A24B" } },
    },
    {
      id: "tpl-editorial", slug: "modern-editorial", name: "Modern Editorial", version: "1.1.0",
      categoryIds: ["cat-wedding", "cat-business", "cat-formal", "cat-education"],
      thumbnail: "https://images.unsplash.com/photo-1632610992723-82d7c212f6d7?crop=entropy&cs=srgb&fm=jpg&q=80",
      style: "Modern", palette: ["#20241F", "#FAF8F3"], tier: "essential", featured: true, isNew: true,
      status: "published", capabilities: ["rsvp", "guestbook"],
      themeId: "editorial", createdAt: iso(-25),
      defaultContent: { theme: { palette: "editorial", fontHeading: "Playfair Display", fontBody: "DM Sans", accent: "#20241F" } },
    },
    {
      id: "tpl-serene", slug: "serene-minimalis", name: "Serene Minimalis", version: "1.0.0",
      categoryIds: ["cat-birthday", "cat-aqiqah", "cat-khitanan", "cat-custom"],
      thumbnail: "https://images.unsplash.com/photo-1541700513212-79f419c0221d?crop=entropy&cs=srgb&fm=jpg&q=80",
      style: "Minimalis", palette: ["#D8C5A9", "#FAF8F3"], tier: "essential", featured: false, isNew: true,
      status: "published", capabilities: ["rsvp", "guestbook"],
      themeId: "editorial", createdAt: iso(-18),
      defaultContent: { theme: { palette: "editorial", fontHeading: "Playfair Display", fontBody: "DM Sans", accent: "#B08A4F" } },
    },
    {
      id: "tpl-blossom", slug: "blossom-ceria", name: "Blossom Ceria", version: "1.0.1",
      categoryIds: ["cat-birthday", "cat-khitanan"],
      thumbnail: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?crop=entropy&cs=srgb&fm=jpg&q=80",
      style: "Modern", palette: ["#C46B7A", "#FDF3F4"], tier: "alive", featured: false, isNew: false,
      status: "published", capabilities: ["music", "rsvp", "guestbook"],
      themeId: "sage", createdAt: iso(-90),
      defaultContent: { theme: { palette: "sage", fontHeading: "Playfair Display", fontBody: "DM Sans", accent: "#C46B7A" } },
    },
    {
      id: "tpl-summit", slug: "summit-professional", name: "Summit Professional", version: "1.0.2",
      categoryIds: ["cat-business", "cat-education", "cat-formal"],
      thumbnail: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?crop=entropy&cs=srgb&fm=jpg&q=80",
      style: "Modern", palette: ["#41586B", "#F2F5F7"], tier: "infinity", featured: false, isNew: false,
      status: "published", capabilities: ["rsvp", "guestbook"],
      themeId: "editorial", createdAt: iso(-110),
      defaultContent: { theme: { palette: "editorial", fontHeading: "DM Sans", fontBody: "DM Sans", accent: "#41586B" } },
    },
    {
      id: "tpl-nur", slug: "nur-lentera", name: "Nur Lentera", version: "1.0.0",
      categoryIds: ["cat-religious", "cat-aqiqah"],
      thumbnail: "https://images.unsplash.com/photo-1564769625905-50e93615e769?crop=entropy&cs=srgb&fm=jpg&q=80",
      style: "Tradisional", palette: ["#2F5D50", "#F4EFE2"], tier: "essential", featured: false, isNew: false,
      status: "published", capabilities: ["rsvp", "guestbook"],
      themeId: "sage", createdAt: iso(-70),
      defaultContent: { theme: { palette: "sage", fontHeading: "Playfair Display", fontBody: "DM Sans", accent: "#2F5D50" } },
    },
    {
      id: "tpl-kanvas", slug: "kanvas-personal", name: "Kanvas Personal", version: "0.9.0-draft",
      categoryIds: ["cat-custom"],
      thumbnail: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?crop=entropy&cs=srgb&fm=jpg&q=80",
      style: "Modern", palette: ["#B08A4F", "#FAF8F3"], tier: "alive", featured: false, isNew: true,
      status: "draft", capabilities: ["rsvp", "guestbook"],
      themeId: "editorial", createdAt: iso(-4),
      defaultContent: {},
    },
    ...WEDDING_EXTRA.map(([id, slug, name, tier, themeId, style, palette, img, ago, featured]): Template => ({
      id, slug, name, version: "1.0.0", categoryIds: ["cat-wedding", "cat-engagement"], thumbnail: img,
      style, palette, tier, featured, isNew: ago < 30, status: "published",
      capabilities: tier === "essential" ? ["music", "rsvp", "guestbook"] : ["music", "video", "story", "rsvp", "guestbook", "gift"],
      themeId, createdAt: iso(-ago),
      defaultContent: { theme: { palette: themeId, fontHeading: "Playfair Display", fontBody: "DM Sans", accent: palette[0] } },
    })),
  ];

  for(const t of templates){
    if(["tpl-linen","tpl-taman","tpl-senja","tpl-gala","tpl-keraton"].includes(t.id))
      t.categoryIds.push("cat-khitanan","cat-birthday");
    t.defaultContent.theme={...(t.defaultContent.theme??defaultContent().theme),palette:t.themeId,
      accent:t.palette[0],master:t.tier,motion:"full",asset:""};
  }
  // --- inv-001: undangan pernikahan Budi & Ayu (published) ---
  const acc1: GiftAccount = { id: "gift-a1", bank: "BCA", holder: "Budi Santoso", number: "1234567890", note: "Transfer a.n. Budi Santoso", hidden: false };
  const acc2: GiftAccount = { id: "gift-a2", bank: "Mandiri", holder: "Ayu Kartika", number: "9876543210", note: "", hidden: false };
  const addr1: GiftAddress = { id: "gift-r1", recipient: "Budi Santoso", address: "Jl. Melati Raya No. 12, Bekasi Timur, Jawa Barat", phone: "+62 812-1111-0001", note: "Paket bisa dikirim hari kerja", hidden: false };
  const sch1: EventSchedule = {
    id: "sch-1a", title: "Akad Nikah", date: dateOnly(45), startTime: "08:00", endTime: "10:00",
    venueName: "Masjid Agung Al-Azhar", address: "Jl. Sisingamangaraja No. 1, Jakarta Selatan",
    mapsUrl: "https://maps.google.com/?q=Masjid+Agung+Al-Azhar+Jakarta", timezone: "Asia/Jakarta",
  };
  const sch2: EventSchedule = {
    id: "sch-1b", title: "Resepsi", date: dateOnly(45), startTime: "11:00", endTime: "14:00",
    venueName: "Plataran Dharmawangsa", address: "Jl. Dharmawangsa Raya No. 6, Jakarta Selatan",
    mapsUrl: "https://maps.google.com/?q=Plataran+Dharmawangsa", timezone: "Asia/Jakarta",
  };
  const story1: StoryItem[] = [
    { id: "st-1", date: "Maret 2022", title: "Pertemuan Pertama", text: "Kami bertemu di sebuah acara kampus dan langsung terbicara panjang tentang buku favorit.", image: IMG.g5 },
    { id: "st-2", date: "Desember 2023", title: "Jalan Bersama", text: "Perjalanan ke Bandung menjadi awal dari hubungan yang tumbuh perlahan namun pasti.", image: IMG.g6 },
    { id: "st-3", date: "Januari 2026", title: "Lamaran", text: "Di hadapan keluarga, kami sepakat melangkah ke jenjang yang lebih serius.", image: IMG.g2 },
  ];

  const inv1Content: InvitationContent = {
    ...defaultContent(),
    cover: { title: "Pernikahan Budi & Ayu", subtitle: formatDateId(dateOnly(45)), image: IMG.g1 },
    organizer: {
      mode: "couple",
      bride: { name: "Ayu Kartika, S.Kom", parents: "Putri kedua dari Bpk. Hendra Wijaya & Ibu Ratna Sari", instagram: "@ayukartika", photo: IMG.g3 },
      groom: { name: "Budi Santoso, S.T.", parents: "Putra pertama dari Bpk. Slamet Santoso & Ibu Wati", instagram: "@budisantoso", photo: IMG.g4 },
      organizerName: "", organizerDesc: "",
    },
    schedules: [sch1, sch2],
    gallery: [IMG.g1, IMG.g2, IMG.g3, IMG.g4],
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    music: { enabled: true, title: "Instrumental Akustik", url: AUDIO },
    story: { enabled: true, items: story1 },
    dressCode: { enabled: true, text: "Earth tone / nuansa hijau sage" },
    rsvp: { enabled: true, deadline: dateOnly(38), quota: 200, allowEdit: true, multiEvent: true },
    guestbook: { enabled: true },
    gift: { enabled: true, accounts: [acc1, acc2], addresses: [addr1] },
    contact: { enabled: true, phone: "+62 812-1111-0001", email: "budi@example.com" },
  };

  const invitations: Invitation[] = [
    {
      id: "inv-001", ownerId: "usr-001", ownerName: "Budi Santoso", templateId: "tpl-botanical", templateName: "Botanical Elegance",
      categoryId: "cat-wedding", title: "Pernikahan Budi & Ayu", slug: "pernikahan-budi-ayu",
      status: "published", paid: true, packageCode: "alive", content: inv1Content, views: 834,
      createdAt: iso(-40), updatedAt: iso(-2), publishedAt: iso(-30), expiresAt: iso(150), firstPaidAt: iso(-40),
      publicationHistory: [{ at: iso(-30), action: "Dipublikasikan" }],
    },
    {
      id: "inv-002", ownerId: "usr-001", ownerName: "Budi Santoso", templateId: "tpl-serene", templateName: "Serene Minimalis",
      categoryId: "cat-aqiqah", title: "Aqiqah Arkaan", slug: "aqiqah-arkaan",
      status: "draft", paid: false, packageCode: null, content: { ...defaultContent(), cover: { title: "Aqiqah Arkaan", subtitle: "Kami mengundang keluarga dan sahabat untuk hadir memberikan doa", image: IMG.g5 }, organizer: { ...defaultContent().organizer, mode: "organizer", organizerName: "Keluarga Budi Santoso", organizerDesc: "Kami bermaksud menyelenggarakan aqiqah putra kami" }, schedules: [{ ...defaultContent().schedules[0], id: "sch-2a", title: "Tasyakuran Aqiqah", date: dateOnly(20), startTime: "09:00", endTime: "12:00", venueName: "Kediaman Keluarga", address: "Jl. Melati Raya No. 12, Bekasi", mapsUrl: "https://maps.google.com/?q=Bekasi+Timur" }] },
      views: 0, createdAt: iso(-7), updatedAt: iso(-1), publishedAt: null, expiresAt: null, publicationHistory: [],
    },
    {
      id: "inv-003", ownerId: "usr-004", ownerName: "Andi Wijaya", templateId: "tpl-royal", templateName: "Royal Heritage",
      categoryId: "cat-wedding", title: "Pernikahan Andi & Sari", slug: "pernikahan-andi-sari",
      status: "published", paid: true, packageCode: "infinity",
      content: { ...defaultContent(), cover: { title: "Pernikahan Andi & Sari", subtitle: formatDateId(dateOnly(60)), image: IMG.g2 }, organizer: { ...defaultContent().organizer, bride: { name: "Sari Puspita", parents: "Putri dari Bpk. Sugeng & Ibu Lily", instagram: "@saripuspita", photo: IMG.g3 }, groom: { name: "Andi Wijaya", parents: "Putra dari Bpk. Wijaya & Ibu Sri", instagram: "@andiwijaya", photo: IMG.g4 }, mode: "couple" }, schedules: [{ ...sch1, id: "sch-3a", title: "Resepsi", date: dateOnly(60), venueName: "Balai Kartini", address: "Jl. Gatot Subroto Kav. 37, Jakarta" }], gallery: [IMG.g2, IMG.g5] },
      views: 1204, createdAt: iso(-70), updatedAt: iso(-10), publishedAt: iso(-65), expiresAt: iso(115), firstPaidAt: iso(-68),
      publicationHistory: [{ at: iso(-65), action: "Dipublikasikan" }],
    },
    {
      id: "inv-004", ownerId: "usr-005", ownerName: "Maya Putri", templateId: "tpl-serene", templateName: "Serene Minimalis",
      categoryId: "cat-birthday", title: "Ulang Tahun ke-25 Maya", slug: "ultah-25-maya",
      status: "published", paid: true, packageCode: "essential",
      content: { ...defaultContent(), cover: { title: "Ulang Tahun ke-25", subtitle: "Mari rayakan bersama!", image: IMG.party }, organizer: { ...defaultContent().organizer, mode: "organizer", organizerName: "Maya Putri", organizerDesc: "Aku mengundangmu untuk merayakan ulang tahunku yang ke-25" }, schedules: [{ ...sch1, id: "sch-4a", title: "Pesta Ulang Tahun", date: dateOnly(15), startTime: "18:00", endTime: "21:00", venueName: "Cafe Kopi Kina", address: "Jl. Kemang Raya No. 8, Jakarta" }] },
      views: 312, createdAt: iso(-20), updatedAt: iso(-5), publishedAt: iso(-18), expiresAt: iso(162), firstPaidAt: iso(-20),
      publicationHistory: [{ at: iso(-18), action: "Dipublikasikan" }],
    },
    {
      id: "inv-005", ownerId: "usr-006", ownerName: "Rizky Pratama", templateId: "tpl-editorial", templateName: "Modern Editorial",
      categoryId: "cat-engagement", title: "Lamaran Rizky & Nadia", slug: "lamaran-rizky-nadia",
      status: "ready", paid: false, packageCode: null,
      content: { ...defaultContent(), cover: { title: "Lamaran Rizky & Nadia", subtitle: formatDateId(dateOnly(30)), image: IMG.g6 }, organizer: { ...defaultContent().organizer, bride: { name: "Nadia Amelia", parents: "Putri dari Bpk. Yusuf & Ibu Amina", instagram: "", photo: "" }, groom: { name: "Rizky Pratama", parents: "Putra dari Bpk. Pratama & Ibu Dewi", instagram: "", photo: "" }, mode: "couple" }, schedules: [{ ...sch1, id: "sch-5a", title: "Acara Lamaran", date: dateOnly(30), venueName: "Kediaman Keluarga Nadia", address: "Jl. Cempaka No. 5, Depok" }] },
      views: 0, createdAt: iso(-3), updatedAt: iso(-3), publishedAt: null, expiresAt: null, publicationHistory: [],
    },
  ];

  const guestNames: [string, string, Guest["rsvpStatus"], number][] = [
    ["Bapak Joko Tingkir", "Keluarga", "attending", 2],
    ["Ibu Ratna Dewi", "Keluarga", "attending", 4],
    ["Keluarga Bpk. Hartono", "Keluarga", "pending", 0],
    ["Agus & Wulan", "Teman Kampus", "attending", 2],
    ["Rendra Mahesa", "Teman Kampus", "not_attending", 0],
    ["Lina Marlina", "Teman Kampus", "undecided", 0],
    ["Bapak Suryadi (Kantor)", "Kantor", "attending", 2],
    ["Ibu Kartini (Kantor)", "Kantor", "attending", 1],
    ["Tim Marketing PT Sinar", "Kantor", "pending", 0],
    ["Dodi Prasetyo", "Teman SMA", "attending", 1],
    ["Wulan Sari", "Teman SMA", "not_attending", 0],
    ["H. Mahmud", "Keluarga", "attending", 3],
    ["Keluarga Hj. Aminah", "Keluarga", "pending", 0],
    ["Fikri Ramadhan", "Teman Kampus", "attending", 2],
  ];
  for(const i of invitations){
    const template=templates.find(t=>t.id===i.templateId);
    if(template)i.content.theme={...i.content.theme,master:template.tier};
    if(i.paid)i.terms=structuredClone(PACKAGES.find(p=>p.code===i.packageCode));
    // Existing demo purchase predates the new QR policy.
    if(i.id==="inv-001" && i.terms){i.terms.qrLimit=100;i.terms.entitlements.qr=true;}
  }
  const guests: Guest[] = guestNames.map(([name, group, st], i) => ({
    id: `gst-${String(i + 1).padStart(3, "0")}`, invitationId: "inv-001", name, group,
    phone: i % 3 === 0 ? `+62 81${(22 + i).toString().padStart(9, "0")}` : "",
    note: st === "attending" && i === 0 ? "Membawa oleh-oleh" : "",
    token: `tk${(i + 1).toString(36)}${(i * 7 + 13).toString(36)}x`,
    rsvpStatus: st, createdAt: iso(-25 + i),
  }));
  const guestRsvp: Record<string, [RsvpEntry["status"], number]> = {
    "gst-001": ["attending", 2], "gst-002": ["attending", 4], "gst-004": ["attending", 2],
    "gst-005": ["not_attending", 0], "gst-006": ["undecided", 0], "gst-007": ["attending", 2],
    "gst-008": ["attending", 1], "gst-010": ["attending", 1], "gst-011": ["not_attending", 0],
    "gst-012": ["attending", 3], "gst-014": ["attending", 2],
  };
  const rsvps: RsvpEntry[] = Object.entries(guestRsvp).map(([gid, [st, count]], i) => {
    const g = guests.find((x) => x.id === gid)!;
    return {
      id: `rsvp-${String(i + 1).padStart(3, "0")}`, invitationId: "inv-001", guestId: gid, name: g.name,
      status: st, count, eventId: i % 2 === 0 ? "sch-1a" : "sch-1b",
      message: st === "attending" ? "Insya Allah hadir, doa yang terbaik untuk keduanya." : "",
      createdAt: iso(-20 + i),
    };
  });

  const gbMessages = [
    ["Rendra Mahesa", "Selamat menempuh hidup baru! Sayang sekali saya belum bisa hadir, doa terbaik selalu."],
    ["Agus & Wulan", "Barakallahu lakuma wa baraka alaikuma. Semoga menjadi keluarga yang sakinah."],
    ["Lina Marlina", "MasyaAllah, akhirnya! Tunggu amplop digitalnya ya hehe. Bahagia selalu kalian berdua."],
    ["Ibu Kartini", "Selamat ya Budi dan Ayu. Semoga langgeng sampai kakek-nenek."],
    ["Dodi Prasetyo", "Dari bangku SMA sampai pelaminan. Congrats bro!"],
    ["H. Mahmud", "Semoga Allah memberkahi pernikahan kalian dan melimpahkan keturunan yang sholeh."],
    ["Fikri Ramadhan", "Siap hadir! Ada dress code khusus? Atmospherenya pasti bagus."],
    ["Nadya Kirana", "Saya teman SMA Ayu, selamat! Liat galerinya bikin terharu."],
    ["Pak RT 04", "Selamat atas pernikahannya, semoga membawa berkah untuk sekitar."],
    ["Wulan Sari", "Terima kasih undangannya, maaf tidak bisa hadir. Sukses selalu!"],
  ];
  const guestbook: GuestbookEntry[] = gbMessages.map(([name, message], i) => ({
    id: `gb-${String(i + 1).padStart(3, "0")}`, invitationId: "inv-001", name, message,
    status: i === 8 ? "hidden" : "visible", createdAt: iso(-18 + i * 2),
  }));

  const orders: Order[] = [
    { id: "ord-1001", number: "RYN-2026-0001", kind: "new", fromPackageCode: null, userId: "usr-001", userName: "Budi Santoso", invitationId: "inv-001", invitationTitle: "Pernikahan Budi & Ayu", packageCode: "alive", packageName: "Alive", amount: 150000, referralDiscount: 37500, couponDiscount: 0, total: 112500, referralCode: "RYNE-DEWI", couponCode: null, status: "paid", createdAt: iso(-40), expiresAt: null },
    { id: "ord-1002", number: "RYN-2026-0002", kind: "new", fromPackageCode: null, userId: "usr-006", userName: "Rizky Pratama", invitationId: "inv-005", invitationTitle: "Lamaran Rizky & Nadia", packageCode: "alive", packageName: "Alive", amount: 150000, referralDiscount: 0, couponDiscount: 0, total: 150000, referralCode: null, couponCode: null, status: "pending", createdAt: iso(-0.2), expiresAt: iso(0.1) },
    { id: "ord-1003", number: "RYN-2026-0003", kind: "new", fromPackageCode: null, userId: "usr-005", userName: "Maya Putri", invitationId: "inv-004", invitationTitle: "Ulang Tahun ke-25 Maya", packageCode: "essential", packageName: "Essential", amount: 100000, referralDiscount: 25000, couponDiscount: 0, total: 75000, referralCode: "RYNE-BUDI", couponCode: null, status: "paid", createdAt: iso(-20), expiresAt: null },
    { id: "ord-1004", number: "RYN-2026-0004", kind: "new", fromPackageCode: null, userId: "usr-004", userName: "Andi Wijaya", invitationId: "inv-003", invitationTitle: "Pernikahan Andi & Sari", packageCode: "alive", packageName: "Alive", amount: 150000, referralDiscount: 0, couponDiscount: 50000, total: 100000, referralCode: null, couponCode: "GRATIS50K", status: "paid", createdAt: iso(-68), expiresAt: null },
    { id: "ord-1005", number: "RYN-2026-0005", kind: "new", fromPackageCode: null, userId: "usr-007", userName: "Fajar Nugroho", invitationId: "inv-005", invitationTitle: "Lamaran Rizky & Nadia", packageCode: "essential", packageName: "Essential", amount: 100000, referralDiscount: 0, couponDiscount: 0, total: 100000, referralCode: null, couponCode: null, status: "failed", createdAt: iso(-2), expiresAt: null },
    { id: "ord-1006", number: "RYN-2026-0006", kind: "new", fromPackageCode: null, userId: "usr-008", userName: "Dewi Lestari", invitationId: "inv-004", invitationTitle: "Ulang Tahun ke-25 Maya", packageCode: "alive", packageName: "Alive", amount: 150000, referralDiscount: 0, couponDiscount: 0, total: 150000, referralCode: null, couponCode: null, status: "paid", createdAt: iso(-9), expiresAt: null },
    { id: "ord-1007", number: "RYN-2026-0007", kind: "new", fromPackageCode: null, userId: "usr-009", userName: "Galih Saputra", invitationId: "inv-003", invitationTitle: "Pernikahan Andi & Sari", packageCode: "essential", packageName: "Essential", amount: 100000, referralDiscount: 25000, couponDiscount: 0, total: 75000, referralCode: "RYNE-BUDI", couponCode: null, status: "paid", createdAt: iso(-1), expiresAt: null },
  ];

  // Upgrade order example: Andi upgraded Alive → Infinity (pays the regular-price difference).
  orders.push({ id: "ord-1008", number: "RYN-2026-0008", kind: "upgrade", fromPackageCode: "alive", userId: "usr-004", userName: "Andi Wijaya", invitationId: "inv-003", invitationTitle: "Pernikahan Andi & Sari", packageCode: "infinity", packageName: "Alive → Infinity", amount: 100000, referralDiscount: 0, couponDiscount: 0, total: 100000, referralCode: null, couponCode: null, status: "paid", createdAt: iso(-50), expiresAt: null });
  const payments: Payment[] = orders.slice(0, 5).map((o, i) => ({
    id: `pay-200${i + 1}`, orderId: o.id, method: "qris",
    status: o.status === "paid" ? "paid" : o.status,
    expiresAt: o.expiresAt ?? iso(-40), paidAt: o.status === "paid" ? o.createdAt : null,
    reference: `QRIS-${o.number}-${i + 1}`,
  }));

  const referrals: ReferralRecord[] = [
    { id: "ref-3001", referrerId: "usr-001", referrerName: "Budi Santoso", referredUserId: "usr-003", referredUserName: "Siti Rahma", orderId: "ord-1003", amount: 100000, commissionRate: 10, commissionAmount: 10000, status: "paid", campaign: null, createdAt: iso(-20) },
    { id: "ref-3002", referrerId: "usr-001", referrerName: "Budi Santoso", referredUserId: "usr-008", referredUserName: "Dewi Lestari", orderId: "ord-1006", amount: 150000, commissionRate: 10, commissionAmount: 15000, status: "paid", campaign: "Wedding Season", createdAt: iso(-9) },
    { id: "ref-3003", referrerId: "usr-001", referrerName: "Budi Santoso", referredUserId: "usr-009", referredUserName: "Galih Saputra", orderId: "ord-1007", amount: 100000, commissionRate: 10, commissionAmount: 10000, status: "approved", campaign: "Wedding Season", createdAt: iso(-1) },
    { id: "ref-3004", referrerId: "usr-001", referrerName: "Budi Santoso", referredUserId: "usr-006", referredUserName: "Rizky Pratama", orderId: "ord-1002", amount: 150000, commissionRate: 10, commissionAmount: 15000, status: "pending", campaign: null, createdAt: iso(-0.2) },
    { id: "ref-3005", referrerId: "usr-003", referrerName: "Siti Rahma", referredUserId: "usr-005", referredUserName: "Maya Putri", orderId: "ord-1003", amount: 100000, commissionRate: 15, commissionAmount: 15000, status: "paid", campaign: null, createdAt: iso(-20) },
    { id: "ref-3006", referrerId: "usr-005", referrerName: "Maya Putri", referredUserId: "usr-009", referredUserName: "Galih Saputra", orderId: "ord-1007", amount: 100000, commissionRate: 10, commissionAmount: 10000, status: "paid", campaign: null, createdAt: iso(-1) },
  ];

  const withdrawals: Withdrawal[] = [
    { id: "wd-4001", userId: "usr-001", userName: "Budi Santoso", amount: 50000, bankName: "BCA", accountNumber: "1234567890", accountHolder: "Budi Santoso", status: "paid", adminNote: "Transfer terverifikasi.", requestedAt: iso(-12), paidAt: iso(-10) },
    { id: "wd-4002", userId: "usr-001", userName: "Budi Santoso", amount: 30000, bankName: "BCA", accountNumber: "1234567890", accountHolder: "Budi Santoso", status: "review", adminNote: "", requestedAt: iso(-1), paidAt: null },
    { id: "wd-4003", userId: "usr-003", userName: "Siti Rahma", amount: 15000, bankName: "Mandiri", accountNumber: "1122334455", accountHolder: "Siti Rahma", status: "paid", adminNote: "", requestedAt: iso(-15), paidAt: iso(-14) },
    { id: "wd-4004", userId: "usr-005", userName: "Maya Putri", amount: 10000, bankName: "BRI", accountNumber: "5544332211", accountHolder: "Maya Putri", status: "requested", adminNote: "", requestedAt: iso(-0.5), paidAt: null },
  ];

  const coupons: Coupon[] = [
    { id: "cpn-1", code: "GRATIS50K", type: "fixed", value: 50000, packages: ["alive", "infinity"], minPurchase: 150000, maxDiscount: 50000, usageLimit: 100, usedCount: 12, perUserLimit: 1, newCustomersOnly: false, startDate: dateOnly(-30), endDate: dateOnly(60), publicVisible: true, stackableWithReferral: false, status: "active" },
    { id: "cpn-2", code: "WEDDING10", type: "percent", value: 10, packages: ["essential", "alive", "story", "beyond", "infinity"], minPurchase: 0, maxDiscount: 25000, usageLimit: 500, usedCount: 45, perUserLimit: 1, newCustomersOnly: true, startDate: dateOnly(-10), endDate: dateOnly(80), publicVisible: true, stackableWithReferral: false, status: "active" },
    { id: "cpn-3", code: "PRIVATE-VIP", type: "percent", value: 15, packages: ["infinity"], minPurchase: 0, maxDiscount: 40000, usageLimit: 20, usedCount: 3, perUserLimit: 1, newCustomersOnly: false, startDate: dateOnly(-60), endDate: dateOnly(120), publicVisible: false, stackableWithReferral: false, status: "active" },
    { id: "cpn-4", code: "LAMA2025", type: "fixed", value: 25000, packages: ["essential"], minPurchase: 0, maxDiscount: 25000, usageLimit: 50, usedCount: 50, perUserLimit: 1, newCustomersOnly: false, startDate: dateOnly(-200), endDate: dateOnly(-30), publicVisible: true, stackableWithReferral: false, status: "inactive" },
  ];

  const promotions: Promotion[] = [
    { id: "promo-1", name: "Promo Awal Tahun", packages: ["essential", "alive"], discountType: "percent", discountValue: 10, startDate: dateOnly(-15), endDate: dateOnly(15), status: "active", budget: 5000000, usageLimit: 200, eligibility: "Semua pelanggan" },
    { id: "promo-2", name: "Ramadan Berkah", packages: ["infinity"], discountType: "fixed", discountValue: 50000, startDate: dateOnly(45), endDate: dateOnly(75), status: "draft", budget: 3000000, usageLimit: 100, eligibility: "Pelanggan baru" },
  ];

  const campaigns: Campaign[] = [
    { id: "cp-1", name: "Wedding Season", description: "Bonus komisi musim pernikahan untuk semua affiliate aktif.", startDate: dateOnly(-10), endDate: dateOnly(50), eligiblePackages: ["alive", "infinity"], bonusType: "percent", bonusValue: 5, maxRate: 20, budget: 2000000, priority: 1, status: "active", participants: 6 },
    { id: "cp-2", name: "Year-End Rally", description: "Kampanye akhir tahun dengan bonus komisi tetap.", startDate: dateOnly(150), endDate: dateOnly(200), eligiblePackages: ["essential", "alive", "story", "beyond", "infinity"], bonusType: "fixed", bonusValue: 5000, maxRate: 25, budget: 1500000, priority: 2, status: "draft", participants: 0 },
  ];

  const auditLogs: AuditLog[] = [
    { id: "log-1", actor: "admin@ryne.id", action: "Mengubah komisi", target: "usr-008 (Dewi Lestari)", detail: "10% → 20% — Alasan: kampanye Wedding Season", createdAt: iso(-10) },
    { id: "log-2", actor: "admin@ryne.id", action: "Menandai penarikan dibayar", target: "wd-4001", detail: "Rp 50.000 ke BCA 1234567890", createdAt: iso(-10) },
    { id: "log-3", actor: "admin@ryne.id", action: "Menangguhkan akun", target: "usr-007 (Fajar Nugroho)", detail: "Indikasi self-referral", createdAt: iso(-2) },
    { id: "log-4", actor: "admin@ryne.id", action: "Membuat kupon", target: "cpn-2 (WEDDING10)", detail: "10% maks Rp 25.000", createdAt: iso(-10) },
    { id: "log-5", actor: "admin@ryne.id", action: "Menonaktifkan paket", target: "pkg-lama", detail: "Paket lama disembunyikan dari katalog", createdAt: iso(-30) },
    { id: "log-6", actor: "system", action: "Pembayaran kedaluwarsa", target: "ord-1005", detail: "Tidak ada konfirmasi dalam 30 menit", createdAt: iso(-2) },
  ];

  const content: ContentBlock[] = [
    { id: "ct-1", key: "hero", title: "Hero Beranda", body: "Undangan digital yang dibuat dengan hati\nRayakan momen spesial Anda dengan undangan digital yang elegan, personal, dan mudah dibagikan.", updatedAt: iso(-30), status: "published" },
    { id: "ct-2", key: "announcement", title: "Pengumuman Situs", body: "", updatedAt: iso(-5), status: "draft" },
    { id: "ct-3", key: "faq_intro", title: "Pengantar FAQ", body: "Pertanyaan yang paling sering diajukan tentang RyneInvite.", updatedAt: iso(-30), status: "published" },
  ];

  const bankAccounts = [
    { id: "bank-1", userId: "usr-001", bankName: "BCA", accountNumber: "1234567890", accountHolder: "Budi Santoso" },
    { id: "bank-2", userId: "usr-003", bankName: "Mandiri", accountNumber: "1122334455", accountHolder: "Siti Rahma" },
  ];

  return {
    meta: { nextId: 1 },
    users, templates, invitations, guests, rsvps, guestbook, orders, payments,
    referrals, withdrawals, coupons, promotions, campaigns, auditLogs,
    featureFlags: DEFAULT_FEATURE_FLAGS, content, bankAccounts,
  };
}

function formatDateId(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}
