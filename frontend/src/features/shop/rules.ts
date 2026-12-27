import type { Invitation, Template, PackagePlan } from "@/types";
import { PACKAGES } from "@/config/site";
export const DAY = 86400000;
export const extras = {
  photos: ["10 foto tambahan", 10000],
  qr: ["Check-in QR", 25000],
  archive: ["Ryne Memories", 25000],
  help: ["Terima beres", 49000],
  extend: ["Perpanjang 6 bulan", 25000],
  brand: ["Tanpa watermark", 10000],
} as const;
export type Extra = keyof typeof extras;
export function read<T>(key: string, d: T): T {
  try {
    return JSON.parse(localStorage.getItem("ryne:" + key) ?? "null") ?? d;
  } catch {
    return d;
  }
}
export function write(key: string, data: unknown) {
  localStorage.setItem("ryne:" + key, JSON.stringify(data));
}
export const cost = (k: Extra) => read<number>("extra:" + k, extras[k][1]);
export const keys = Object.keys(extras) as Extra[];
export const included = (i: Invitation, k: Extra) =>
  i.extras?.includes(k) ||
  (!i.single &&
    ((["qr", "archive", "brand"].includes(k) &&
      ["premium", "exclusive"].includes(i.packageCode ?? "")) ||
      (k === "help" && i.packageCode === "exclusive")));
export function offer(t: Pick<Template, "tier" | "id">) {
  const base = { basic: 39000, premium: 59000, exclusive: 79000 }[t.tier];
  return read("offer:" + t.id, {
    price: base,
    referral: 5,
    promo: 0,
    months: 3,
    photos: 8,
    mode: "both",
  });
}
export function singlePrice(t: Pick<Template, "tier" | "id">) {
  const o = offer(t);
  return o.promo || o.price;
}
export function planFor(i: Invitation): PackagePlan {
  const p = PACKAGES.find((x) => x.code === (i.packageCode ?? "basic"))!;
  const o = offer({ id: i.templateId, tier: p.code });
  const price = i.single ? o.promo || o.price : p.price;
  return {
    ...p,
    ...(i.single
      ? {
          name: "Satuan",
          price,
          referralPrice: Math.round(price * (1 - o.referral / 100)),
          storageMb: 20,
          photoLimit: o.photos,
          activePeriodMonths: o.months,
        }
      : {}),
    ...i.terms,
  };
}
export function months(start: string, n: number) {
  const d = new Date(start),
    day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(
    Math.min(
      day,
      new Date(
        Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
      ).getUTCDate(),
    ),
  );
  return d.toISOString();
}
export const credit = (i: Invitation) => i.basePaid ?? planFor(i).price;
export const limit = (i: Invitation) =>
  planFor(i).photoLimit + (included(i, "photos") ? 10 : 0);
export const expired = (i: Invitation) =>
  !!i.expiresAt && Date.parse(i.expiresAt) <= Date.now();
export const draftExpired = (i: Invitation) =>
  !i.paid && Date.parse(i.createdAt) + 14 * DAY < Date.now();
