import type { InvitationContent, Template } from "@/types";
import { buildSeed, defaultContent } from "@/services/mock/fixtures";

// Demo content for template previews — derived from the seeded showcase invitation
// with the template's own theme applied. Never touches a customer's real data.
let cached: InvitationContent | null = null;

export function demoContentFor(
  t: Pick<
    Template,
    "tier" | "categoryIds" | "themeId" | "defaultContent" | "name"
  >,
): InvitationContent {
  if (!cached) cached = buildSeed().invitations[0].content;
  const cat = t.categoryIds[0];
  const base = structuredClone(cached);
  if (cat === "cat-khitanan" || cat === "cat-birthday") {
    const name = cat === "cat-birthday" ? "Ulang Tahun Nara" : "Khitanan Arka";
    base.cover.title = name;
    base.cover.image = "";
    base.organizer = {
      ...defaultContent().organizer,
      mode: "organizer",
      organizerName: "Keluarga Aditya",
    };
    base.schedules = [
      { ...base.schedules[0], title: name, venueName: "Taman Melati" },
    ];
    base.gallery = [];
    base.hiddenSections = ["story", "gift"];
  }
  const theme = t.defaultContent.theme ?? base.theme;
  return { ...base, theme: { ...theme, master: t.tier, palette: t.themeId } };
}
