import { supportsScene } from "@/features/studio/models";
import {
  canUseTemplate,
  canUseTier,
  effectivePackage,
  type TierCode,
} from "@/features/packages/tiers";
import type { Invitation, InvitationContent, Template } from "@/types";
import { MockApiError } from "./api/base";
import { db } from "./mock/store";

export function fitsDesign(
  inv: Invitation,
  code: TierCode = effectivePackage(inv.packageCode),
) {
  const master = inv.content.theme.master;
  if (
    inv.content.theme.scene &&
    (!master || !supportsScene(master, inv.content.theme.scene))
  )
    return false;
  const grant = inv.designGrant;
  if (
    inv.paid &&
    grant &&
    grant.templateId === inv.templateId &&
    grant.tier === master
  )
    return canUseTier(code, grant.tier);
  const template = db.templates.find((t) => t.id === inv.templateId);
  return (
    !!template &&
    canUseTemplate(code, template) &&
    (!master || master === template.tier)
  );
}

export function requireDesign(
  inv: Invitation,
  code: TierCode = effectivePackage(inv.packageCode),
) {
  if (!fitsDesign(inv, code))
    throw new MockApiError(
      422,
      "Desain tidak tersedia di paket ini. Pilih template yang sesuai atau naikkan paket.",
    );
}

export function pinDesign(inv: Invitation) {
  requireDesign(inv);
  const tier =
    inv.content.theme.master ??
    db.templates.find((t) => t.id === inv.templateId)!.tier;
  inv.designGrant = { templateId: inv.templateId, tier };
}

// Keep the customer's original document untouched. A legacy invalid design
// gets a plain reading view until the owner chooses a compatible template.
function readingCopy(
  content: InvitationContent,
  template?: Template,
): InvitationContent {
  const image = content.cover.image;
  const personal =
    image.startsWith("data:") ||
    (image &&
      !image.startsWith("/covers/") &&
      template &&
      image !== template.thumbnail);
  return {
    ...content,
    backgrounds: undefined,
    cover: { ...content.cover, image: personal ? image : "" },
    theme: {
      master: "essential",
      palette: "sage",
      fontHeading: "Playfair Display",
      fontBody: "DM Sans",
      accent: "#68765A",
    },
  };
}

export function publicContent(inv: Invitation) {
  const live = inv.liveContent ?? inv.content;
  const code = effectivePackage(inv.packageCode);
  // A pending redesign must never replace the last published document.
  const sameDesign = inv.liveTemplateId
    ? inv.liveTemplateId === inv.templateId
    : !(inv.liveContent && inv.revised);
  const allowed =
    canUseTier(code, live.theme.master ?? "essential") &&
    (!live.theme.scene ||
      (!!live.theme.master &&
        supportsScene(live.theme.master, live.theme.scene))) &&
    (!sameDesign || fitsDesign(inv, code));
  if (allowed) return live;
  return readingCopy(
    live,
    db.templates.find((t) => t.id === (inv.liveTemplateId ?? inv.templateId)),
  );
}

export function ownerView(inv: Invitation): Invitation {
  if (fitsDesign(inv)) return inv;
  return {
    ...inv,
    templateBlocked: true,
    content: readingCopy(
      inv.content,
      db.templates.find((t) => t.id === inv.templateId),
    ),
    liveContent: inv.liveContent ? publicContent(inv) : undefined,
  };
}
