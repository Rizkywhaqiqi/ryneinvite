import type { InvitationContent } from "@/types";

export const destinations = {
  opening: "Sambutan",
  couple: "Profil",
  schedule: "Jadwal & lokasi",
  countdown: "Hitung mundur",
  story: "Kisah",
  gallery: "Galeri",
  dresscode: "Busana",
  rsvp: "Konfirmasi hadir",
  gift: "Kirim hadiah",
  contact: "Kontak",
  closing: "Penutup",
  guestbook: "Ucapan",
} as const;
export type Destination = keyof typeof destinations;

// Older invitations store the guestbook separately from sectionsOrder.
export function visibleSections(c: InvitationContent): Destination[] {
  const order = new Set([...c.sectionsOrder, "guestbook"]);
  const shown = (key: Destination) =>
    order.has(key) && !c.hiddenSections.includes(key);
  const schedule = shown("schedule") && c.schedules.length > 0;
  const enabled: Record<Destination, boolean> = {
    opening: true,
    couple: true,
    schedule,
    countdown: schedule && c.countdownEnabled && !!c.schedules[0]?.date,
    story: c.story.enabled && !!c.story.items.length,
    gallery: !!(c.gallery.length || c.videoUrl),
    dresscode: c.dressCode.enabled && !!c.dressCode.text,
    rsvp: c.rsvp.enabled,
    gift:
      c.gift.enabled &&
      [...c.gift.accounts, ...c.gift.addresses].some((a) => !a.hidden),
    contact: c.contact.enabled && !!(c.contact.phone || c.contact.email),
    closing: true,
    guestbook: c.guestbook.enabled,
  };
  return Array.from(order).filter(
    (key): key is Destination =>
      Object.hasOwn(destinations, key) &&
      shown(key as Destination) &&
      enabled[key as Destination],
  );
}

// Project only published, visible fields. Never mutate the owner's source document.
export function guestContent(source: InvitationContent): InvitationContent {
  const c = {
    ...source,
    organizer: { ...source.organizer },
    guestbook: { ...source.guestbook },
    rsvp: { ...source.rsvp },
  };
  const visible = visibleSections(c);
  const has = (key: Destination) => visible.includes(key);
  const blank = { name: "", parents: "", instagram: "", photo: "" };
  if (!has("couple") || c.organizer.mode === "organizer") {
    c.organizer.bride = { ...blank };
    c.organizer.groom = { ...blank };
  }
  if (!has("couple") || c.organizer.mode === "couple") {
    c.organizer.organizerName = "";
    c.organizer.organizerDesc = "";
  }
  if (!has("opening")) c.opening = { greeting: "", quote: "" };
  if (!has("schedule")) {
    c.schedules = [];
    c.rsvp.multiEvent = false;
  }
  if (!has("story")) c.story = { enabled: false, items: [] };
  if (!has("gallery")) {
    c.gallery = [];
    c.videoUrl = "";
  }
  if (!has("contact")) c.contact = { enabled: false, phone: "", email: "" };
  if (!has("dresscode")) c.dressCode = { enabled: false, text: "" };
  if (!has("closing")) c.closing = { message: "" };
  if (!c.music.enabled) c.music = { enabled: false, title: "", url: "" };
  c.gift = {
    enabled: has("gift"),
    accounts: has("gift") ? c.gift.accounts.filter((a) => !a.hidden) : [],
    addresses: has("gift") ? c.gift.addresses.filter((a) => !a.hidden) : [],
  };
  c.quote = { enabled: "" };
  c.guestbook.enabled = has("guestbook");
  c.rsvp.enabled = has("rsvp");
  c.sectionsOrder = ["cover", ...visible];
  c.hiddenSections = [];
  return c;
}
