import { CATEGORIES } from "@/config/site";
import { signature } from "@/features/studio/signature";
import { flagships, flagshipSlugs } from "@/features/studio/flagships";
import { cinematicBeyond, masters } from "@/features/studio/library";
import { variation } from "@/features/studio/manifest";
import type { Template } from "@/types";

export const collection = [
  [
    "telaga",
    "Telaga Senja",
    "cat-wedding",
    "alive",
    "Botani",
    "sage",
    "#36584A",
    "#E6D1AC",
  ],
  [
    "hilal",
    "Hilal Keemasan",
    "cat-khitanan",
    "essential",
    "Tradisional",
    "editorial",
    "#245265",
    "#F0C87E",
  ],
  [
    "angkasa",
    "Naik ke Angkasa",
    "cat-birthday",
    "beyond",
    "Modern",
    "editorial",
    "#87465A",
    "#FFCAAC",
  ],
  [
    "savana",
    "Savana Jingga",
    "cat-wedding",
    "story",
    "Modern",
    "editorial",
    "#874832",
    "#FFD1A3",
  ],
  [
    "astara",
    "Astara",
    "cat-wedding",
    "infinity",
    "Klasik",
    "royal",
    "#905160",
    "#FCD89F",
  ],
  [
    "purnama",
    "Pendopo Purnama",
    "cat-wedding",
    "story",
    "Tradisional",
    "royal",
    "#774763",
    "#FFDAA0",
  ],
] as const;

export function illustratedTemplates(): Template[] {
  const film: Template = {
    ...variation(cinematicBeyond, 1),
    id: "ryne-aurora-lakeside",
    slug: "aurora-lakeside",
    version: "1.0.0",
    featured: true,
    createdAt: "2026-12-28T00:00:00Z",
  };
  const designs = collection.map<Template>(
    ([slug, name, category, tier, style, themeId, accent, second]) => ({
      id: "ryne-" + slug,
      slug,
      name,
      categoryIds: [category],
      tier,
      version: "1.0.0",
      status: "published",
      thumbnail: "/covers/" + slug + ".svg",
      style,
      themeId,
      palette: [accent, second],
      capabilities: [
        "music",
        "rsvp",
        "guestbook",
        ...(tier === "essential" ? [] : ["video", "gift", "story"]),
      ],
      isNew: true,
      featured: true,
      createdAt: "2026-12-28T00:00:00Z",
      defaultContent: {
        theme: {
          palette: themeId,
          fontHeading: "Playfair Display",
          fontBody: "DM Sans",
          master: tier,
          accent,
          motion: "full",
          asset: "",
        },
      },
    }),
  );
  const masterDesigns = masters
    .filter((m) => m.schema === 5 && m.master !== "beyond")
    .map((m) => {
      const slug = m.name.toLowerCase().replaceAll(" ", "-");
      return {
        ...variation(m, 1),
        id: "ryne-" + slug,
        slug,
        version: "1.0.0",
        featured: true,
        createdAt: m.scene === "aurora-walk" ? "2026-12-29T00:00:00Z" : "2026-12-28T00:00:00Z",
      };
    });
  const launch = flagships.map((m): Template => ({
    ...variation(m, 1),
    id: "ryne-" + flagshipSlugs[m.master],
    slug: flagshipSlugs[m.master],
    categoryIds: CATEGORIES.filter(c => c.status === "active").map(c => c.id),
    style: signature[m.master].style,
    palette: {
      essential: ["#D8C5A9", "#68765A"], alive: ["#C9A24B", "#20241F"],
      story: ["#68765A", "#C9A24B"], beyond: ["#41586B", "#C9A24B"],
      infinity: ["#41586B", "#C46B7A"],
    }[m.master],
    version: "2.0.0",
    featured: true,
    createdAt: "2026-12-29T00:00:00Z",
  }));
  return [...launch, ...[...designs, film, ...masterDesigns].map(t => ({
    ...t, status: "archived" as const, featured: false,
  }))];
}
