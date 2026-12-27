import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { TIER_LABEL, type TierCode } from "./tiers";

export function TierBadge({ tier, locked = false, className, testId }: { tier: TierCode; locked?: boolean; className?: string; testId?: string }) {
  return (
    <span data-testid={testId}
      className={cn("inline-flex items-center gap-1 border px-1.5 py-0.5 text-[0.6rem] font-semibold tracking-[0.14em] uppercase",
        tier === "exclusive" ? "border-[#C9A24B]/50 bg-[#C9A24B]/10 text-[#8A6A22]" : tier === "premium" ? "border-olive/40 bg-olive/10 text-olive-dark" : "border-charcoal/20 bg-white/70 text-charcoal/70",
        className)}>
      {locked && <Lock className="h-2.5 w-2.5" aria-hidden />}{TIER_LABEL[tier]}
    </span>
  );
}
