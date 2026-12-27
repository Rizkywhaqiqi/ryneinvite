import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, Search, Inbox, AlertTriangle, ChevronLeft, ChevronRight, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function Logo({ className, inverse = false, to = "/" }: { className?: string; inverse?: boolean; to?: string }) {
  return (
    <Link to={to} data-testid="brand-logo" className={cn("inline-flex items-baseline gap-1 select-none", className)}>
      <span className={cn("font-heading text-2xl font-medium tracking-tight", inverse ? "text-ivory" : "text-foreground")}>Ryne</span>
      <span className={cn("text-[0.7rem] font-bold uppercase tracking-[0.28em]", inverse ? "text-sand" : "text-olive")}>Invite</span>
      <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-olive" aria-hidden />
    </Link>
  );
}

type Tone = "neutral" | "success" | "warning" | "error" | "info" | "olive";
const TONES: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  success: "bg-success/10 text-success border-success/25",
  warning: "bg-warning/10 text-warning border-warning/25",
  error: "bg-destructive/10 text-destructive border-destructive/25",
  info: "bg-info/10 text-info border-info/25",
  olive: "bg-accent text-accent-foreground border-olive/25",
};

const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draf", tone: "neutral" },
  ready: { label: "Siap Publikasi", tone: "info" },
  published: { label: "Dipublikasikan", tone: "success" },
  unpublished: { label: "Tidak Dipublikasikan", tone: "warning" },
  expired: { label: "Kedaluwarsa", tone: "error" },
  archived: { label: "Diarsipkan", tone: "neutral" },
  pending: { label: "Menunggu", tone: "warning" },
  paid: { label: "Lunas", tone: "success" },
  failed: { label: "Gagal", tone: "error" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
  refunded: { label: "Dikembalikan", tone: "info" },
  attending: { label: "Hadir", tone: "success" },
  not_attending: { label: "Tidak Hadir", tone: "error" },
  undecided: { label: "Ragu-ragu", tone: "warning" },
  requested: { label: "Diajukan", tone: "warning" },
  review: { label: "Ditinjau", tone: "info" },
  approved: { label: "Disetujui", tone: "olive" },
  processing: { label: "Diproses", tone: "info" },
  rejected: { label: "Ditolak", tone: "error" },
  active: { label: "Aktif", tone: "success" },
  inactive: { label: "Nonaktif", tone: "neutral" },
  suspended: { label: "Ditangguhkan", tone: "error" },
  visible: { label: "Tampil", tone: "success" },
  hidden: { label: "Disembunyikan", tone: "neutral" },
  ended: { label: "Berakhir", tone: "neutral" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = STATUS_MAP[status] ?? { label: status, tone: "neutral" as Tone };
  return (
    <span
      data-testid={`status-badge-${status}`}
      className={cn("inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-medium whitespace-nowrap", TONES[s.tone], className)}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {s.label}
    </span>
  );
}

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="label-caps mb-1.5">{eyebrow}</p>}
        <h1 data-testid="page-title" className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div data-testid="empty-state" className="flex flex-col items-start gap-3 border border-dashed border-border bg-card/50 px-6 py-10 sm:items-center sm:text-center">
      <div className="text-muted-foreground">{icon ?? <Inbox className="h-6 w-6" />}</div>
      <div>
        <p className="font-medium">{title}</p>
        {description && <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" data-testid="error-state" className="flex items-start gap-3 border border-destructive/30 bg-destructive/5 p-4 text-sm">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
      <div className="flex-1">
        <p className="font-medium text-destructive">Data tidak dapat dimuat</p>
        <p className="text-muted-foreground">{message ?? "Periksa koneksi Anda lalu coba lagi."}</p>
      </div>
      {onRetry && <Button size="sm" variant="outline" onClick={onRetry} data-testid="error-retry-btn">Coba lagi</Button>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-sm bg-muted", className)} />;
}

export async function copyText(text: string, label = "Disalin") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(label);
    return true;
  } catch {
    toast.error("Gagal menyalin — salin secara manual.");
    return false;
  }
}

export function CopyButton({ value, label = "Salin", toastLabel, testId, variant = "outline", size = "sm" }: {
  value: string; label?: string; toastLabel?: string; testId: string;
  variant?: "outline" | "ghost" | "default" | "secondary"; size?: "sm" | "default" | "xs" | "icon-sm";
}) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button" variant={variant} size={size} data-testid={testId}
      onClick={async () => {
        if (await copyText(value, toastLabel ?? "Berhasil disalin")) {
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        }
      }}
      aria-label={label}
    >
      {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {size !== "icon-sm" && <span>{done ? "Tersalin" : label}</span>}
    </Button>
  );
}

export function ShareButton({ url, text, testId }: { url: string; text: string; testId: string }) {
  return (
    <Button
      type="button" variant="outline" size="sm" data-testid={testId}
      onClick={async () => {
        if (navigator.share) {
          try { await navigator.share({ title: "RyneInvite", text, url }); } catch { /* dismissed */ }
        } else {
          await copyText(url, "Tautan disalin");
        }
      }}
    >
      <Share2 className="h-3.5 w-3.5" /> Bagikan
    </Button>
  );
}

export function whatsappUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function SearchInput({ value, onChange, placeholder = "Cari...", testId }: { value: string; onChange: (v: string) => void; placeholder?: string; testId: string }) {
  return (
    <div className="relative w-full sm:max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        data-testid={testId} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder} className="h-10 pl-9" aria-label={placeholder}
      />
    </div>
  );
}

export function Pagination({ page, totalPages, total, onPage, testId = "pagination" }: { page: number; totalPages: number; total: number; onPage: (p: number) => void; testId?: string }) {
  if (total === 0) return null;
  return (
    <div data-testid={testId} className="flex items-center justify-between gap-3 pt-4 text-sm text-muted-foreground">
      <span>{total} data · halaman {page} dari {totalPages}</span>
      <div className="flex gap-1">
        <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Halaman sebelumnya" data-testid={`${testId}-prev`}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon-sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Halaman berikutnya" data-testid={`${testId}-next`}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel = "Konfirmasi", destructive = false, onConfirm, children, pending = false, testId = "confirm-dialog",
}: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description: string;
  confirmLabel?: string; destructive?: boolean; onConfirm: () => void; children?: ReactNode; pending?: boolean; testId?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid={testId}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid={`${testId}-cancel`}>Batal</Button>
          <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm} disabled={pending} data-testid={`${testId}-confirm`}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function StatBlock({ label, value, hint, testId, estimate = false }: { label: string; value: ReactNode; hint?: string; testId: string; estimate?: boolean }) {
  return (
    <div data-testid={testId} className="border border-border bg-card p-4">
      <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
        {estimate && <span className="rounded-sm border border-warning/30 px-1 text-[0.6rem] text-warning normal-case">Estimasi</span>}
      </p>
      <p className="mt-2 font-mono text-xl font-medium tracking-tight sm:text-2xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function DemoBanner({ text }: { text?: string }) {
  return (
    <div data-testid="demo-mode-banner" className="border-b border-warning/25 bg-warning/10 px-4 py-1.5 text-center text-xs text-warning">
      {text ?? "Mode Demonstrasi — data fiktif, autentikasi & pembayaran tiruan (bukan transaksi nyata)."}
    </div>
  );
}

export function SectionCard({ title, action, children, className, testId }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; testId?: string }) {
  return (
    <section data-testid={testId} className={cn("border border-border bg-card", className)}>
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}
