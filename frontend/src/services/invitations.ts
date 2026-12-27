// Invitation services — lifecycle, wizard creation, schema-driven content updates.
import type { Invitation, InvitationContent, InvitationStatus } from "@/types";
import { db, persist, nextId } from "./mock/store";
import { processList } from "./mock/engine";
import { defaultContent, uid } from "./mock/fixtures";
import { MockApiError, ok } from "./api/base";
import { slugify } from "@/lib/format";
import type { ListQuery, Paginated } from "@/types";
import { PACKAGES } from "@/config/site";
import { TIER_LABEL, canUseTemplate, effectivePackage, type TierCode } from "@/features/packages/tiers";

export const invitationService = {
  listMine(ownerId: string, q: ListQuery = {}): Promise<Paginated<Invitation>> {
    return ok(processList(
      db.invitations.filter((i) => i.ownerId === ownerId),
      q,
      ["title", "templateName", "status"],
    ));
  },

  get(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    return ok(inv);
  },

  getPublicBySlug(slug: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.slug === slug && i.status === "published");
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan atau belum dipublikasikan.");
    inv.views += 1; // demo view counter; production must not write on every page view
    persist();
    return ok(inv);
  },

  create(input: { ownerId: string; ownerName: string; templateId: string; categoryId: string; title: string; packageCode?: TierCode }): Promise<Invitation> {
    const tpl = db.templates.find((t) => t.id === input.templateId);
    if (!tpl) throw new MockApiError(422, "Template tidak valid.");
    if (input.packageCode && !canUseTemplate(input.packageCode, tpl)) {
      throw new MockApiError(422, `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]}.`);
    }
    const base = defaultContent();
    const content: InvitationContent = { ...base, ...(tpl.defaultContent as Partial<InvitationContent>) };
    let slug = slugify(input.title) || "undangan";
    if (db.invitations.some((i) => i.slug === slug)) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const inv: Invitation = {
      id: nextId("inv"), ownerId: input.ownerId, ownerName: input.ownerName,
      templateId: tpl.id, templateName: tpl.name, categoryId: input.categoryId,
      title: input.title, slug, status: "draft", paid: false, packageCode: input.packageCode ?? null,
      content, views: 0, createdAt: now, updatedAt: now, publishedAt: null,
      expiresAt: null, publicationHistory: [],
    };
    db.invitations.push(inv);
    persist();
    return ok(inv);
  },

  // Autosave: debounced, dirty-checked by the editor before calling.
  updateContent(id: string, content: InvitationContent): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    inv.content = content;
    inv.updatedAt = new Date().toISOString();
    persist();
    return ok(inv);
  },

  // Wizard re-entry / checkout "Ganti paket": free package + template change while UNPAID.
  updateDraftSetup(id: string, input: { packageCode?: TierCode; templateId?: string }): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    if (inv.paid && input.packageCode && input.packageCode !== inv.packageCode) {
      throw new MockApiError(409, "Paket undangan yang sudah lunas hanya dapat dinaikkan melalui upgrade.");
    }
    const pkg = input.packageCode ?? effectivePackage(inv.packageCode);
    const tpl = db.templates.find((t) => t.id === (input.templateId ?? inv.templateId));
    if (!tpl) throw new MockApiError(422, "Template tidak valid.");
    const templateChanged = tpl.id !== inv.templateId;
    // Legacy rule: an existing invitation keeps its current template even if above its package.
    if (!canUseTemplate(pkg, tpl) && (templateChanged || input.packageCode)) {
      throw new MockApiError(422, templateChanged
        ? `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]}.`
        : `Template ${tpl.name} tidak tersedia di paket ${TIER_LABEL[pkg]}. Ganti template terlebih dahulu.`);
    }
    if (input.packageCode) inv.packageCode = input.packageCode;
    if (templateChanged) { inv.templateId = tpl.id; inv.templateName = tpl.name; }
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
      throw new MockApiError(402, "Publikasi memerlukan pembayaran paket yang terverifikasi.");
    }
    const pkg = PACKAGES.find((p) => p.code === inv.packageCode)!;
    const now = new Date();
    inv.status = "published";
    inv.publishedAt = now.toISOString();
    // Active period is anchored to the first payment (upgrades extend from the same anchor).
    const anchor = inv.firstPaidAt ? new Date(inv.firstPaidAt) : now;
    inv.expiresAt = new Date(anchor.getTime() + pkg.activePeriodMonths * 30 * 24 * 3600 * 1000).toISOString();
    inv.publicationHistory.push({ at: inv.publishedAt, action: "Dipublikasikan" });
    persist();
    return ok(inv);
  },

  unpublish(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    inv.status = "unpublished";
    inv.publishedAt = null;
    inv.publicationHistory.push({ at: new Date().toISOString(), action: "Dibatalkan publikasi" });
    persist();
    return ok(inv);
  },

  extend(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv || !inv.expiresAt) throw new MockApiError(422, "Hanya undangan dengan masa aktif yang dapat diperpanjang.");
    inv.expiresAt = new Date(new Date(inv.expiresAt).getTime() + 90 * 24 * 3600 * 1000).toISOString();
    inv.publicationHistory.push({ at: new Date().toISOString(), action: "Masa aktif diperpanjang 90 hari (demo)" });
    persist();
    return ok(inv);
  },

  duplicate(id: string): Promise<Invitation> {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    const now = new Date().toISOString();
    const copy: Invitation = {
      ...structuredClone(inv), id: nextId("inv"),
      title: `${inv.title} (Salinan)`,
      slug: `${inv.slug}-copy-${Math.random().toString(36).slice(2, 5)}`,
      status: "draft", paid: false, packageCode: null, views: 0, firstPaidAt: null,
      createdAt: now, updatedAt: now, publishedAt: null, expiresAt: null, publicationHistory: [],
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
