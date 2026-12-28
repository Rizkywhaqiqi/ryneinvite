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
  ["purnama","Pendopo Purnama","cat-wedding","story","Tradisional","royal","#774763","#FFDAA0"],
] as const;

export function illustratedTemplates(): Template[] {
  return collection.map(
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
}
