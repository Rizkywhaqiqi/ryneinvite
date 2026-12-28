import { credit } from "@/features/shop/rules";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useInvitation } from "@/features/invitations/hooks";
import { useSession } from "@/hooks/useSession";
import { formatIDR } from "@/lib/format";
import { checkoutService } from "@/services/checkout";
import { invitationService } from "@/services/invitations";
import type { PackagePlan, OrderKind } from "@/types";
import {
  effectivePackage,
  higherTiers,
  canUseTier,
  packageByCode,
  TIER_LABEL,
  TIER_ORDER,
  type TierCode,
} from "./tiers";

export function TierBadge({
  tier,
  locked,
  testId,
}: {
  tier: TierCode;
  locked?: boolean;
  testId?: string;
}) {
  return (
    <span
      data-testid={testId}
      className="inline-flex rounded-full bg-ivory px-2 py-1 text-xs font-medium text-charcoal"
    >
      {TIER_LABEL[tier]}
      {locked ? " · Terkunci" : ""}
    </span>
  );
}
export function OrderKindBadge({
  kind,
  testId,
}: {
  kind: OrderKind;
  testId?: string;
}) {
  return (
    <span data-testid={testId} className="rounded border px-2 py-1 text-xs">
      {kind === "upgrade" ? "Naik paket" : "Baru"}
    </span>
  );
}
export function PackageCard({
  p,
  selected,
  templateCount,
  onSelect,
}: {
  p: PackagePlan;
  selected: boolean;
  templateCount: number;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      data-testid={"package-" + p.code}
      onClick={onSelect}
      className="flex flex-col gap-3 rounded-xl border bg-card p-5 text-left hover:border-olive aria-pressed:ring-2 aria-pressed:ring-olive"
    >
      <span className="font-heading text-2xl">{p.name}</span>
      <strong>{formatIDR(p.price)} · 180 hari sejak terbit</strong>
      <span className="text-sm">{p.experience}</span>
      <span>{templateCount} template</span>
      {p.features.map((f) => (
        <span key={f} className="text-sm">
          {f}
        </span>
      ))}
      <span className="mt-auto font-medium text-olive">
        {selected ? "Terpilih" : "Pilih " + p.name}
      </span>
    </button>
  );
}
export function PackageDialog({
  invitationId,
  open,
  onOpenChange,
  target,
}: {
  invitationId: string;
  open: boolean;
  onOpenChange: (value: boolean) => void;
  target?: TierCode;
}) {
  const { data: inv, isError } = useInvitation(invitationId);
  const session = useSession(),
    qc = useQueryClient(),
    nav = useNavigate();
  const current = effectivePackage(inv?.packageCode);
  const options = inv?.paid
    ? higherTiers(current)
    : TIER_ORDER.filter((t) => t !== current);
  const change = useMutation({
    mutationFn: async (code: TierCode) => {
      if (!inv || !session || inv.ownerId !== session.userId)
        throw Error("Undangan tidak tersedia.");
      if (inv.paid) {
        const order = await checkoutService.createUpgradeOrder({
          invitationId,
          userId: session.userId,
          userName: session.name,
          toPackageCode: code,
        });
        return order.id;
      }
      const updated = await invitationService.updateDraftSetup(invitationId, {
        packageCode: code,
      });
      qc.setQueryData(["invitation", invitationId], { ...updated });
      return null;
    },
    onSuccess: (id) => {
      for (const key of ["invitations", "orders", "quote"])
        void qc.invalidateQueries({ queryKey: [key] });
      onOpenChange(false);
      if (id) nav("/payment/" + id);
    },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{inv?.paid ? "Naik paket" : "Ganti paket"}</DialogTitle>
        <DialogDescription>
          {target && (
            <>Desain atau fitur ini memerlukan minimal {TIER_LABEL[target]}. </>
          )}
          {inv?.paid
            ? "Fitur baru terbuka setelah pembayaran selisih berhasil. Masa aktif dan tautan tetap sama."
            : "Pilih paket yang mendukung template saat ini."}
        </DialogDescription>
        {isError
          ? "Undangan tidak tersedia."
          : !inv
            ? "Memuat paket…"
            : options.length === 0
              ? "Anda sudah memakai paket tertinggi."
              : options
                  .filter(
                    (c) =>
                      packageByCode(c).status === "active" &&
                      (!target || canUseTier(c, target)),
                  )
                  .map((code) => {
                    const p = packageByCode(code);
                    return (
                      <Button
                        key={code}
                        variant={code === target ? "default" : "outline"}
                        disabled={change.isPending}
                        onClick={() => change.mutate(code)}
                      >
                        {p.name} ·{" "}
                        {formatIDR(
                          inv.paid ? p.regularPrice - credit(inv) : p.price,
                        )}{" "}
                        · {inv.paid ? "masa aktif tetap" : "180 hari"}
                      </Button>
                    );
                  })}
        {change.error && <p role="alert">{change.error.message}</p>}
      </DialogContent>
    </Dialog>
  );
}
