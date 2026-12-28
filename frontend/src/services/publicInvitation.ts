import { publicContent } from "./templateAccess";
import type { InvitationContent } from "@/types";
import { guestContent } from "@/features/invitation-runtime/sections";
import { expired, included, read } from "@/features/shop/rules";
import { db } from "./mock/store";
import { MockApiError } from "./api/base";

export interface PublicInvitation {
  id: string;
  slug: string;
  hideBrand: boolean;
  content: InvitationContent;
}

export interface GuestAccess {
  name: string;
  seats: number;
}

export interface PublicInvitationApi {
  getPublicBySlug(slug: string): Promise<PublicInvitation>;
  resolveGuest(id: string, token: string): Promise<GuestAccess | null>;
}

export const publicInvitationService: PublicInvitationApi = {
  async getPublicBySlug(slug) {
    const inv = db.invitations.find(
      (i) =>
        i.slug === slug && i.status === "published" && i.paid && !expired(i),
    );
    if (!inv) throw new MockApiError(404, "Undangan tidak tersedia.");
    if (!sessionStorage.getItem("view:" + inv.id)) {
      inv.views++;
      sessionStorage.setItem("view:" + inv.id, "1");
    }
    return {
      id: inv.id,
      slug: inv.slug,
      hideBrand: included(inv, "brand"),
      content: structuredClone(guestContent(publicContent(inv))),
    };
  },
  async resolveGuest(id, token) {
    if (!token) return null;
    const inv = db.invitations.find(
      (i) => i.id === id && i.status === "published" && i.paid && !expired(i),
    );
    const guest = db.guests.find(
      (g) => g.invitationId === id && g.token === token,
    );
    if (!inv || !guest) return null;
    const seats =
      inv.paid && included(inv, "qr")
        ? read<Record<string, number>>("passes:" + id, {})[token]
        : 0;
    return {
      name: guest.name,
      seats: Number.isSafeInteger(seats) && seats > 0 ? seats : 0,
    };
  },
};
