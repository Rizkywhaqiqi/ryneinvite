import type { InvitationContent } from "@/types";

export function missingDetails(content: InvitationContent) {
  const { cover, organizer, schedules } = content;
  const missing = [];
  if (!cover.title.trim()) missing.push("judul");
  if (organizer.mode === "couple") {
    if (!organizer.groom.name.trim() || !organizer.bride.name.trim())
      missing.push("nama kedua mempelai");
  } else if (!organizer.organizerName.trim())
    missing.push("nama penyelenggara");
  if (!schedules.length) missing.push("jadwal acara");
  schedules.forEach((s, index) => {
    const suffix = schedules.length > 1 ? " acara " + (index + 1) : "";
    if (!s.date) missing.push("tanggal" + suffix);
    if (!s.venueName.trim() && !s.address.trim() && !s.mapsUrl.trim())
      missing.push("lokasi" + suffix);
  });
  return missing;
}
