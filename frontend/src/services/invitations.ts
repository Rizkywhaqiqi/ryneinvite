import { ownerView, pinDesign, requireDesign } from "./templateAccess";
import {
  applyDesign,
  checkPersonalization,
} from "@/features/invitations/design";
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
// Update the cache only after the complete snapshot fits in browser storage.
function commitDraft(inv: Invitation): Promise<Invitation> {
  const index = db.invitations.findIndex((i) => i.id === inv.id);
  if (index < 0) throw new MockApiError(404, "Undangan tidak ditemukan.");
  const previous = db.invitations[index];
  db.invitations[index] = inv;
  try {
    persist(true);
  } catch (error) {
    db.invitations[index] = previous;
    throw error;
  }
  return ok(structuredClone(inv));
}

export const invitationService = {
  listMine(ownerId: string, q: ListQuery = {}): Promise<Paginated<Invitation>> {
    return ok(
      processList(
        db.invitations
          .filter((i) => i.ownerId === ownerId)
          .map(lifecycle)
          .map(ownerView),
        q,
        ["title", "templateName", "status"],
      ),
    );
  },

  get(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    return ok(structuredClone(ownerView(lifecycle(inv))));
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
    if (!canUseTemplate(effectivePackage(input.packageCode), tpl)) {
      throw new MockApiError(
        422,
        `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]}.`,
      );
    }
    if (!tpl.categoryIds.includes(input.categoryId))
      throw new MockApiError(422, "Template tidak tersedia untuk acara ini.");
    const content = input.content
      ? structuredClone(input.content)
      : baseFor(tpl, input.categoryId);
    checkPersonalization(content, effectivePackage(input.packageCode));
    const masterTheme = tpl.defaultContent.theme;
    content.theme.master = tpl.tier;
    content.theme.asset = masterTheme?.asset;
    content.theme.scene = masterTheme?.scene;
    content.theme.edition = masterTheme?.edition;
    content.theme.masterVersion = masterTheme?.masterVersion;
    content.theme.sceneAssets = structuredClone(masterTheme?.sceneAssets);
    content.theme.layers = structuredClone(masterTheme?.layers);
    content.theme.motion = masterTheme?.motion;
    content.theme.cinema = structuredClone(masterTheme?.cinema);
    content.theme.motionTracks = structuredClone(masterTheme?.motionTracks);
    content.theme.worldTitle = masterTheme?.worldTitle;
    content.theme.start = masterTheme?.start;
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
    if (content.gallery.length > limit(inv))
      throw Error("Batas foto terlampaui.");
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
  saveDraft(
    id: string,
    input: { templateId: string; title: string; content: InvitationContent },
  ): Promise<Invitation> {
    const { content, templateId, title } = input;
    const inv = structuredClone(db.invitations.find((i) => i.id === id));
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    if (draftExpired(inv)) throw Error("Draf sudah berakhir.");
    if (
      content.gallery.length > limit(inv) &&
      content.gallery.length > inv.content.gallery.length
    )
      throw Error("Batas foto terlampaui.");
    if (templateId !== inv.templateId)
      throw new MockApiError(409, "Desain sudah berubah. Muat ulang editor.");
    requireDesign(inv);
    inv.title = title.trim() || inv.title;
    if (
      inv.status === "published" &&
      JSON.stringify(content) !== JSON.stringify(inv.content)
    ) {
      if (!inv.liveContent || !inv.revised)
        inv.liveTemplateId ??= inv.templateId;
      inv.liveContent ??= structuredClone(inv.content);
      inv.revised = true;
    }
    checkPersonalization(
      content,
      effectivePackage(inv.packageCode),
      inv.content,
    );
    if (
      content.theme.master !== inv.content.theme.master ||
      content.theme.asset !== inv.content.theme.asset ||
      content.theme.scene !== inv.content.theme.scene ||
      content.theme.edition !== inv.content.theme.edition ||
      content.theme.masterVersion !== inv.content.theme.masterVersion ||
      JSON.stringify(content.theme.sceneAssets) !== JSON.stringify(inv.content.theme.sceneAssets) ||
      JSON.stringify(content.theme.layers) !==
        JSON.stringify(inv.content.theme.layers) ||
      content.theme.worldTitle !== inv.content.theme.worldTitle ||
      content.theme.start !== inv.content.theme.start ||
      JSON.stringify(content.theme.cinema) !== JSON.stringify(inv.content.theme.cinema) ||
      JSON.stringify(content.theme.motionTracks) !== JSON.stringify(inv.content.theme.motionTracks) ||
      content.theme.motion !== inv.content.theme.motion
    )
      throw new MockApiError(409, "Desain sudah berubah. Muat ulang editor.");
    inv.content = structuredClone(content);
    inv.updatedAt = new Date().toISOString();
    return commitDraft(inv);
  },

  // Wizard re-entry / checkout "Ganti paket": free package + template change while UNPAID.
  updateDraftSetup(
    id: string,
    input: { packageCode?: TierCode; templateId?: string },
  ): Promise<Invitation> {
    const inv = structuredClone(db.invitations.find((i) => i.id === id));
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
    const templateChanged =
      tpl.id !== inv.templateId ||
      (inv.content.theme.master !== tpl.tier && !!inv.content.theme.master);
    if (templateChanged && !tpl.categoryIds.includes(inv.categoryId))
      throw new MockApiError(422, "Template tidak tersedia untuk acara ini.");
    if (!templateChanged) requireDesign(inv, pkg);
    if (templateChanged && !canUseTemplate(pkg, tpl)) {
      throw new MockApiError(
        422,
        `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]}.`,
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
      if (input.packageCode === "essential") {
        inv.content.music = {
          enabled: inv.content.music.enabled,
          url: "",
          title: "",
        };
        inv.content.theme = { ...inv.content.theme, blur: 0, glare: 0 };
        delete inv.content.backgrounds;
      }
    }
    if (templateChanged && inv.status === "published") {
      if (!inv.liveContent || !inv.revised)
        inv.liveTemplateId ??= inv.templateId;
      inv.liveContent ??= structuredClone(inv.content);
      inv.revised = true;
    }
    if (templateChanged) {
      const old = db.templates.find((t) => t.id === inv.templateId);
      applyDesign(
        inv.content,
        old && baseFor(old, inv.categoryId).cover.image,
        baseFor(tpl, inv.categoryId),
      );
      inv.templateId = tpl.id;
      inv.templateName = tpl.name;
      inv.designGrant = undefined;
      if (inv.paid) pinDesign(inv);
    }
    inv.updatedAt = new Date().toISOString();
    return commitDraft(inv);
  },

  // Publish requires verified payment (demo: paid flag) + valid package.
  publish(id: string): Promise<Invitation> {
    const inv = structuredClone(db.invitations.find((i) => i.id === id));
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    if (!inv.paid || !inv.packageCode) {
      throw new MockApiError(
        402,
        "Publikasi memerlukan pembayaran paket yang terverifikasi.",
      );
    }
    const now = new Date();
    pinDesign(inv);
    const missing = missingDetails(inv.content);
    if (missing.length)
      throw Error("Lengkapi " + missing.join(", ") + " sebelum terbit.");
    const initial = !inv.firstPublishedAt && !inv.publishedAt;
    const first = inv.firstPublishedAt ?? inv.publishedAt ?? now.toISOString();
    const end =
      inv.expiresAt ?? new Date(Date.parse(first) + 180 * DAY).toISOString();
    if (Date.parse(end) <= Date.now())
      throw Error("Masa aktif sudah berakhir.");
    inv.liveTemplateId = inv.templateId;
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
    const result = commitDraft(inv);
    if (initial) record("published");
    return result;
  },

  unpublish(id: string): Promise<Invitation> {
    const inv = structuredClone(db.invitations.find((i) => i.id === id));
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    if (inv.publishedAt) inv.firstPublishedAt ??= inv.publishedAt;
    inv.status = "unpublished";
    inv.publishedAt = null;
    inv.publicationHistory.push({
      at: new Date().toISOString(),
      action: "Dibatalkan publikasi",
    });
    return commitDraft(inv);
  },

  duplicate(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    const now = new Date().toISOString();
    requireDesign(inv);
    const copy: Invitation = {
      ...structuredClone(inv),
      firstPublishedAt: undefined,
      qrBonus: 0,
      extras: [],
      terms: undefined,
      liveContent: undefined,
      liveTemplateId: undefined,
      designGrant: undefined,
      revised: false,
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
    if (status === "published") return invitationService.publish(id);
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
