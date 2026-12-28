import { missingDetails } from "@/features/invitations/readiness";
import { baseFor } from "@/features/invitation-runtime/demo";
import { record } from "@/features/sales/metrics";
// Invitation services — lifecycle, wizard creation, schema-driven content updates.
import { draftExpired, expired, DAY, limit } from "@/features/shop/rules";
import type { Invitation, InvitationContent, InvitationStatus } from "@/types";
import { db, persist, nextId } from "./mock/store";
import { processList } from "./mock/engine";
import { uid } from "./mock/fixtures";
import { MockApiError, ok } from "./api/base";
import { slugify } from "@/lib/format";
import type { ListQuery, Paginated } from "@/types";

import {
  TIER_LABEL,
  canUseTemplate,
  effectivePackage,
  type TierCode,
} from "@/features/packages/tiers";

function lifecycle(i: Invitation): Invitation {
  return i.status !== "archived" && expired(i)
    ? { ...i, status: "expired" }
    : i;
}
export const invitationService = {
  listMine(ownerId: string, q: ListQuery = {}): Promise<Paginated<Invitation>> {
    return ok(
      processList(
        db.invitations.filter((i) => i.ownerId === ownerId).map(lifecycle),
        q,
        ["title", "templateName", "status"],
      ),
    );
  },

  get(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    return ok(lifecycle(inv));
  },

  getPublicBySlug(slug: string): Promise<Invitation> {
    const inv = db.invitations.find(
      (i) => i.slug === slug && i.status === "published" && !expired(i),
    );
    if (!inv)
      throw new MockApiError(
        404,
        "Undangan tidak ditemukan atau belum dipublikasikan.",
      );
    if (!sessionStorage.getItem("view:" + inv.id)) {
      inv.views++;
      sessionStorage.setItem("view:" + inv.id, "1");
    }
    return ok({ ...inv, content: inv.liveContent ?? inv.content });
  },

  create(input: {
    ownerId: string;
    ownerName: string;
    templateId: string;
    categoryId: string;
    title: string;
    packageCode?: TierCode;
    content?: InvitationContent;
  }): Promise<Invitation> {
    const tpl = db.templates.find((t) => t.id === input.templateId);
    if (!tpl || tpl.status !== "published")
      throw new MockApiError(422, "Template tidak valid.");
    if (input.packageCode && !canUseTemplate(input.packageCode, tpl)) {
      throw new MockApiError(
        422,
        `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]}.`,
      );
    }
    if (!tpl.categoryIds.includes(input.categoryId))
      throw new MockApiError(422, "Template tidak tersedia untuk acara ini.");
    const content = input.content ?? baseFor(tpl, input.categoryId);
    content.theme.master = tpl.tier;
    let slug = slugify(input.title) || "undangan";
    if (db.invitations.some((i) => i.slug === slug))
      slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const inv: Invitation = {
      id: nextId("inv"),
      ownerId: input.ownerId,
      ownerName: input.ownerName,
      templateId: tpl.id,
      templateName: tpl.name,
      categoryId: input.categoryId,
      title: input.title,
      slug,
      status: "draft",
      paid: false,
      packageCode: input.packageCode ?? null,
      content,
      views: 0,
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
      expiresAt: null,
      publicationHistory: [],
    };
    db.invitations.push(inv);
    try {
      persist(true);
    } catch (e) {
      db.invitations.pop();
      throw e;
    }
    record("draft");
    return ok(inv);
  },

  // Autosave: debounced, dirty-checked by the editor before calling.
  updateContent(id: string, content: InvitationContent): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    if (draftExpired(inv)) throw Error("Draf sudah berakhir.");
    if (
      content.gallery.length > limit(inv) &&
      content.gallery.length > inv.content.gallery.length
    )
      throw Error("Batas foto terlampaui.");
    if (inv.status === "published") {
      inv.liveContent ??= structuredClone(inv.content);
      inv.revised = true;
    }
    if(effectivePackage(inv.packageCode)==="essential" && content.music.url && content.music.url!==inv.content.music.url)
      throw Error("Unggah lagu mulai paket Alive.");
    inv.content = content;
    inv.updatedAt = new Date().toISOString();
    persist(true);
    return ok(inv);
  },

  // Wizard re-entry / checkout "Ganti paket": free package + template change while UNPAID.
  updateDraftSetup(
    id: string,
    input: { packageCode?: TierCode; templateId?: string },
  ): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    if (
      inv.paid &&
      input.packageCode &&
      input.packageCode !== inv.packageCode
    ) {
      throw new MockApiError(
        409,
        "Paket undangan yang sudah lunas hanya dapat dinaikkan melalui upgrade.",
      );
    }
    const pkg = input.packageCode ?? effectivePackage(inv.packageCode);
    const tpl = db.templates.find(
      (t) => t.id === (input.templateId ?? inv.templateId),
    );
    if (!tpl || (tpl.id !== inv.templateId && tpl.status !== "published"))
      throw new MockApiError(422, "Template tidak tersedia.");
    const templateChanged = tpl.id !== inv.templateId;
    // Legacy rule: an existing invitation keeps its current template even if above its package.
    if (!canUseTemplate(pkg, tpl) && (templateChanged || input.packageCode)) {
      throw new MockApiError(
        422,
        templateChanged
          ? `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]}.`
          : `Template ${tpl.name} tidak tersedia di paket ${TIER_LABEL[pkg]}. Ganti template terlebih dahulu.`,
      );
    }
    if (
      input.packageCode &&
      !inv.paid &&
      inv.content.gallery.length > limit({ ...inv, packageCode: pkg })
    )
      throw Error("Kurangi foto sebelum pindah paket.");
    if (input.packageCode && !inv.paid) {
      inv.packageCode = input.packageCode;
      if(input.packageCode==="essential"){
        inv.content.music={enabled:inv.content.music.enabled,url:"",title:""};
        inv.content.theme={...inv.content.theme,blur:0,glare:0};
      }
    }
    if (templateChanged && inv.status === "published") {
      inv.liveContent ??= structuredClone(inv.content);
      inv.revised = true;
    }
    if (templateChanged) {
      const old = db.templates.find((t) => t.id === inv.templateId);
      if (
        old &&
        inv.content.cover.image === baseFor(old, inv.categoryId).cover.image
      )
        inv.content.cover = {
          ...inv.content.cover,
          image: baseFor(tpl, inv.categoryId).cover.image,
        };
      inv.templateId = tpl.id;
      inv.templateName = tpl.name;
      inv.content.theme = {
        ...inv.content.theme,
        ...tpl.defaultContent.theme,
        master: tpl.tier,
      };
    }
    inv.updatedAt = new Date().toISOString();
    persist();
    return ok(inv);
  },

  rename(id: string, title: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    inv.title = title;
    inv.updatedAt = new Date().toISOString();
    persist();
    return ok(inv);
  },

  // Publish requires verified payment (demo: paid flag) + valid package.
  publish(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    if (!inv.paid || !inv.packageCode) {
      throw new MockApiError(
        402,
        "Publikasi memerlukan pembayaran paket yang terverifikasi.",
      );
    }
    const now = new Date();
    const missing = missingDetails(inv.content);
    if (missing.length)
      throw Error("Lengkapi " + missing.join(", ") + " sebelum terbit.");
    const initial = !inv.firstPublishedAt && !inv.publishedAt;
    const first = inv.firstPublishedAt ?? inv.publishedAt ?? now.toISOString();
    const end =
      inv.expiresAt ?? new Date(Date.parse(first) + 180 * DAY).toISOString();
    if (Date.parse(end) <= Date.now())
      throw Error("Masa aktif sudah berakhir.");
    inv.liveContent = structuredClone(inv.content);
    inv.revised = false;
    inv.firstPublishedAt = first;
    inv.status = "published";
    inv.publishedAt = now.toISOString();

    inv.expiresAt = end;
    inv.publicationHistory.push({
      at: inv.publishedAt,
      action: "Dipublikasikan",
    });
    if (initial) record("published");
    persist(true);
    return ok(inv);
  },

  unpublish(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    inv.status = "unpublished";
    inv.publishedAt = null;
    inv.publicationHistory.push({
      at: new Date().toISOString(),
      action: "Dibatalkan publikasi",
    });
    persist();
    return ok(inv);
  },

  duplicate(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    const now = new Date().toISOString();
    const copy: Invitation = {
      ...structuredClone(inv),
      firstPublishedAt: undefined,
      qrBonus: 0,
      extras: [],
      terms: undefined,
      liveContent: undefined,
      basePaid: undefined,
      id: nextId("inv"),
      title: `${inv.title} (Salinan)`,
      slug: `${inv.slug}-copy-${Math.random().toString(36).slice(2, 5)}`,
      status: "draft",
      paid: false,
      packageCode: inv.packageCode,
      views: 0,
      firstPaidAt: null,
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
      expiresAt: null,
      publicationHistory: [],
    };
    db.invitations.push(copy);
    persist();
    return ok(copy);
  },

  setStatus(id: string, status: InvitationStatus): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    inv.status = status;
    persist();
    return ok(inv);
  },

  // Soft delete in demo; production requires explicit confirmation + retention policy.
  remove(id: string): Promise<{ deleted: boolean }> {
    db.invitations = db.invitations.filter((i) => i.id !== id);
    persist();
    return ok({ deleted: true });
  },
};

export { uid };
