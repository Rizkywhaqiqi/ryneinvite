// Package-tier rules shared by wizard, catalog, editor, and checkout.
// Production: the backend is authoritative for access and pricing; these helpers only shape the UI
// and are mirrored by the mock services (which validate again).
import type { PackagePlan, Template } from "@/types";
import { PACKAGES } from "@/config/site";

export type TierCode = PackagePlan["code"];

export const TIER_ORDER: TierCode[] = [
  "essential",
  "alive",
  "story",
  "beyond",
  "infinity",
];
export const TIER_LABEL: Record<TierCode, string> = {
  essential: "Essential",
  alive: "Alive",
  story: "Story",
  beyond: "Beyond",
  infinity: "Infinity",
};

export const tierRank = (code: TierCode) => TIER_ORDER.indexOf(code);

/** Package with code `pkg` may use a template whose minimum tier is `tier`. */
export const canUseTier = (pkg: TierCode, tier: TierCode) =>
  tierRank(tier) >= 0 && tierRank(pkg) >= tierRank(tier);

export const canUseTemplate = (
  pkg: TierCode,
  t: Pick<Template, "tier"> &
    Partial<Pick<Template, "manifest" | "defaultContent">>,
) =>
  canUseTier(pkg, t.tier) &&
  (!t.manifest || t.manifest.master === t.tier) &&
  (t.defaultContent?.theme?.master === undefined ||
    t.defaultContent.theme.master === t.tier);

export const packageByCode = (code: TierCode): PackagePlan =>
  PACKAGES.find((p) => p.code === code)!;

/** Effective package for gating: unpaid drafts without a package are treated as Essential. */
export const effectivePackage = (code: TierCode | null | undefined): TierCode =>
  code ?? "essential";

export const higherTiers = (code: TierCode) =>
  TIER_ORDER.filter((c) => tierRank(c) > tierRank(code));

/** Upgrade price = regular price difference. */
export const upgradeDiff = (from: TierCode, to: TierCode) =>
  Math.max(
    0,
    packageByCode(to).regularPrice - packageByCode(from).regularPrice,
  );
