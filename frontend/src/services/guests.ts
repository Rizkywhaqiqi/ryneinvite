import {visibleSections} from "@/features/invitation-runtime/sections";
// Guest, RSVP, and guestbook services (customer moderation + public visitor endpoints).
import type { Guest, GuestbookEntry, RsvpEntry } from "@/types";
import { db, persist, nextId } from "./mock/store";
import { processList } from "./mock/engine";
import { MockApiError, ok } from "./api/base";
import type { ListQuery, Paginated } from "@/types";

export const guestService = {
  list(invitationId: string, q: ListQuery = {}): Promise<Paginated<Guest>> {
    return ok(processList(
      db.guests.filter((g) => g.invitationId === invitationId),
      q,
      ["name", "group", "note"],
    ));
  },
  add(input: { invitationId: string; name: string; group: string; phone: string; note: string }): Promise<Guest> {
    const guest: Guest = {
      id: nextId("gst"), invitationId: input.invitationId, name: input.name,
      group: input.group, phone: input.phone, note: input.note,
      token: crypto.randomUUID(),
      rsvpStatus: "pending", createdAt: new Date().toISOString(),
    };
    db.guests.push(guest);
    persist();
    return ok(guest);
  },
  update(id: string, patch: Partial<Guest>): Promise<Guest> {
    const g = db.guests.find((x) => x.id === id);
    if (!g) throw new MockApiError(404, "Tamu tidak ditemukan.");
    Object.assign(g, patch);
    persist();
    return ok(g);
  },
  remove(id: string): Promise<{ deleted: boolean }> {
    db.guests = db.guests.filter((g) => g.id !== id);
    persist();
    return ok({ deleted: true });
  },
};

export const rsvpService = {
  list(invitationId: string, q: ListQuery = {}): Promise<Paginated<RsvpEntry>> {
    return ok(processList(
      db.rsvps.filter((r) => r.invitationId === invitationId),
      q,
      ["name", "message"],
    ));
  },
  summary(invitationId: string): Promise<{ attending: number; notAttending: number; undecided: number; pending: number; totalGuests: number; seats: number }> {
    const guests = db.guests.filter((g) => g.invitationId === invitationId);
    const entries = db.rsvps.filter((r) => r.invitationId === invitationId);
    const seats = entries.filter((e) => e.status === "attending").reduce((s, e) => s + e.count, 0);
    return ok({
      attending: entries.filter((e) => e.status === "attending").length,
      notAttending: entries.filter((e) => e.status === "not_attending").length,
      undecided: entries.filter((e) => e.status === "undecided").length,
      pending: guests.filter((g) => g.rsvpStatus === "pending").length,
      totalGuests: guests.length,
      seats,
    });
  },
  submit(invitationId: string, input: { name: string; status: RsvpEntry["status"]; count: number; eventId: string | null; message: string; token?: string }): Promise<RsvpEntry> {
    const i=db.invitations.find(v=>v.id===invitationId)
    const cfg=(i?.liveContent??i?.content)?.rsvp
    if(!i||i.status!=="published"||!cfg?.enabled||!visibleSections(i.liveContent??i.content).includes("rsvp")||i.expiresAt&&Date.parse(i.expiresAt)<=Date.now()||cfg.deadline&&Date.parse(cfg.deadline+"T23:59:59+07:00")<Date.now())throw Error("RSVP ditutup.")
    if(!input.name.trim()||!Number.isInteger(input.count)||input.count<0)throw Error("Periksa nama dan jumlah tamu.")
    const guest = input.token ? db.guests.find((g) => g.invitationId === invitationId && g.token === input.token) : undefined;
    const entry: RsvpEntry = {
      id: nextId("rsvp"), invitationId, guestId: guest?.id ?? null,
      name: input.name.trim(), status: input.status, count: Math.max(0, input.count),
      eventId: input.eventId, message: input.message, createdAt: new Date().toISOString(),
    };
    const old=guest&&db.rsvps.find(x=>x.invitationId===invitationId&&x.guestId===guest.id&&(!cfg.multiEvent||x.eventId===entry.eventId))
    if(old&&!cfg.allowEdit)throw Error("Konfirmasi sudah tercatat.")
    if(cfg.quota&&entry.status==="attending"&&db.rsvps.filter(x=>x!==old&&x.invitationId===invitationId&&x.status==="attending").reduce((n,x)=>n+x.count,0)+entry.count>cfg.quota)throw Error("Kuota tidak cukup.")
    if(old){entry.id=old.id;Object.assign(old,entry)}else db.rsvps.push(entry);
    if (guest) {
      guest.rsvpStatus = input.status;
    }
    persist();
    return ok(entry);
  },
};

export const guestbookService = {
  listPublic(slug: string, page: number, pageSize = 6): Promise<{ items: GuestbookEntry[]; hasMore: boolean }> {
    const inv = db.invitations.find((i) => i.slug === slug);
    if (!inv || inv.status!=="published"||inv.expiresAt&&Date.parse(inv.expiresAt)<=Date.now()||!visibleSections(inv.liveContent??inv.content).includes("guestbook")) return ok({ items: [], hasMore: false });
    const all = db.guestbook.filter((g) => g.invitationId === inv.id && g.status === "visible")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const items = all.slice(0, page * pageSize);
    return ok({ items, hasMore: items.length < all.length });
  },
  listModeration(invitationId: string, q: ListQuery = {}): Promise<Paginated<GuestbookEntry>> {
    return ok(processList(
      db.guestbook.filter((g) => g.invitationId === invitationId),
      q,
      ["name", "message"],
    ));
  },
  // Cloudflare Turnstile verification belongs on the future backend before accepting writes.
  submit(invitationId: string, input: { name: string; message: string }): Promise<GuestbookEntry> {
    if (!input.name.trim() || !input.message.trim()) throw new MockApiError(422, "Nama dan ucapan wajib diisi.");
    const i=db.invitations.find(x=>x.id===invitationId)
    if(!i||i.status!=="published"||i.expiresAt&&Date.parse(i.expiresAt)<=Date.now()||!visibleSections(i.liveContent??i.content).includes("guestbook"))throw Error("Buku tamu ditutup.")
    const entry: GuestbookEntry = {
      id: nextId("gb"), invitationId, name: input.name.trim(), message: input.message.trim(),
      status: "visible", createdAt: new Date().toISOString(),
    };
    db.guestbook.push(entry);
    persist();
    return ok(entry);
  },
  setStatus(id: string, status: GuestbookEntry["status"]): Promise<GuestbookEntry> {
    const g = db.guestbook.find((x) => x.id === id);
    if (!g) throw new MockApiError(404, "Ucapan tidak ditemukan.");
    g.status = status;
    persist();
    return ok(g);
  },
  remove(id: string): Promise<{ deleted: boolean }> {
    db.guestbook = db.guestbook.filter((g) => g.id !== id);
    persist();
    return ok({ deleted: true });
  },
};
