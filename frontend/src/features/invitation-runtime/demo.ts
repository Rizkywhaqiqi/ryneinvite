import { coverFor } from "@/features/studio/manifest";
import type { InvitationContent, Template } from "@/types";
import { defaultContent } from "@/services/mock/fixtures";
import { eventFor, trialTitle, type Trial } from "@/features/sales/selection";

export function baseFor(t: Template, categoryId: string): InvitationContent {
  const c = { ...defaultContent(), ...structuredClone(t.defaultContent) };
  const couple = ["cat-wedding", "cat-engagement"].includes(categoryId);
  c.theme.master = t.tier;
  c.theme.palette = t.themeId;
  c.cover.image = t.manifest?.asset ? "" : coverFor(t, categoryId);
  if (categoryId !== "cat-wedding") {
    c.opening = {
      greeting: "Dengan penuh sukacita",
      quote:
        "Kami mengundang Anda untuk merayakan hari istimewa ini bersama kami.",
    };
    c.schedules[0].title = "Acara utama";
    c.organizer.mode = couple ? "couple" : "organizer";
    c.closing.message = "Terima kasih atas doa dan kehadiran Anda.";
  }
  return c;
}
export function demoContentFor(
  t: Template,
  slug?: string | null,
  trial?: Trial,
): InvitationContent {
  const cat = eventFor(t, slug);
  const c = baseFor(t, cat.id);
  const couple = c.organizer.mode === "couple";
  const name =
    cat.id === "cat-birthday"
      ? "Nara"
      : cat.id === "cat-khitanan"
        ? "Arka"
        : "";
  c.cover.title =
    (trial && trialTitle(trial, cat.id, cat.name)) ||
    (couple ? "Dimas & Anisa" : cat.name + (name ? " " + name : ""));
  if (trial?.image) c.cover.image = trial.image;
  if (couple) {
    c.organizer.groom.name = trial?.nameA.trim() || "Dimas";
    c.organizer.bride.name = trial?.nameB.trim() || "Anisa";
  } else c.organizer.organizerName = trial?.nameA.trim() || "Keluarga Aditya";
  const date =
    trial?.date ||
    new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10);
  c.cover.subtitle = new Date(date + "T00:00:00").toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  Object.assign(c.schedules[0], {
    date,
    venueName: "Taman Melati",
    address: "Jl. Melati No. 12, Pontianak",
    title: cat.id === "cat-wedding" ? "Resepsi" : cat.name,
  });
  if (t.manifest?.scene === "aurora-film" && cat.id === "cat-wedding") {
    const reception = c.schedules[0];
    c.schedules.unshift({...reception, id:"demo-akad", title:"Akad Nikah"});
    Object.assign(reception,{startTime:"11:00",endTime:"14:00"});
  }
  if (couple && t.tier !== "essential" && t.capabilities.includes("story"))
    c.story = {
      enabled: true,
      items: [
        {
          id: "pertemuan",
          title: "Pertama bertemu",
          date: "Juli 2023",
          text: "Satu meja di kedai kopi, dua buku yang sama. Dari sanalah percakapan kami bermula.",
          image: "",
        },
      ],
    };
  return c;
}
