import type { InvitationContent, Template } from "@/types";
import { buildSeed } from "@/services/mock/fixtures";

// Demo content for template previews — derived from the seeded showcase invitation
// with the template's own theme applied. Never touches a customer's real data.
let cached: InvitationContent | null = null;

export function demoContentFor(t: Pick<Template, "themeId" | "defaultContent" | "name">): InvitationContent {
  if (!cached) cached = buildSeed().invitations[0].content;
  const base = structuredClone(cached);
  const theme = t.defaultContent.theme ?? base.theme;
  return { ...base, theme: { ...theme, palette: t.themeId } };
}
