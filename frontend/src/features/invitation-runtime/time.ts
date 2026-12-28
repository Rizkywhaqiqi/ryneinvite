export function zone(tz: string) {
  if (tz === "Asia/Makassar") return { label: "WITA", offset: "+08:00" };
  if (tz === "Asia/Jayapura") return { label: "WIT", offset: "+09:00" };
  return { label: "WIB", offset: "+07:00" };
}

export function fmtDate(d: string) {
  if (!d) return "Tanggal belum diatur";
  return new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
