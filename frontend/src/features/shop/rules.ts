import type { Invitation, PackagePlan } from "@/types";
import { refreshPlan, PACKAGES } from "@/config/site";
export const DAY = 86400000;
export const extras = {
  passes: ["100 QR tamu tambahan", 15000],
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
export const cost = (k: Extra) => extras[k][1];
export const keys = Object.keys(extras) as Extra[];
export function planFor(i: Invitation): PackagePlan {
  return (
    i.terms ??
    refreshPlan(PACKAGES.find((p) => p.code === i.packageCode) ?? PACKAGES[0])
  );
}
export const included = (i: Invitation, k: "qr" | "archive" | "brand") =>
  k !== "qr" || (i.packageCode !== "essential" && planFor(i).qrLimit > 0);
export const qrCapacity = (i: Invitation) =>
  planFor(i).qrLimit + (i.qrBonus ?? 0);
export const canAdd = (i: Invitation) =>
  i.paid && included(i, "qr") && !expired(i);
export const credit = (i: Invitation) => planFor(i).regularPrice;
export const limit = (i: Invitation) => planFor(i).photoLimit;
export const expired = (i: Invitation) =>
  !!i.expiresAt && Date.parse(i.expiresAt) <= Date.now();
export const draftExpired = (i: Invitation) =>
  !i.paid && i.status === "expired";
export const estimate = (paid: number, hpp: number, commission: number) => {
  const fee = Math.round((paid * commission) / 100);
  const profit = paid - hpp - fee;
  return { fee, profit, margin: paid > 0 ? profit / paid : 0 };
};
