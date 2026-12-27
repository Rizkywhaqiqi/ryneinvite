import { offer,singlePrice } from "@/features/shop/rules";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Maximize2, Minimize2, Monitor, Smartphone, Tablet } from "lucide-react";
import { templateService } from "@/services/catalog";
import { buttonVariants } from "@/components/ui/button";
import { CATEGORIES } from "@/config/site";
import { ErrorState, Skeleton } from "@/components/shared";
import { cn } from "@/lib/utils";
import InvitationRenderer from "@/features/invitation-runtime/InvitationRenderer";
import { demoContentFor } from "@/features/invitation-runtime/demo";
import { TierBadge } from "@/features/packages/TierBadge";
import { TIER_LABEL, packageByCode } from "@/features/packages/tiers";
import { formatIDR } from "@/lib/format";

const CAPS: Record<string, string> = { music: "Musik latar", video: "Video", story: "Kisah perjalanan", rsvp: "RSVP", guestbook: "Buku tamu", gift: "Amplop digital" };

export function TemplateDetail() {
  const { slug } = useParams();
  const q = useQuery({ queryKey: ["template", slug], queryFn: () => templateService.bySlug(slug!), retry: false });
  if (q.isError) return <div className="mx-auto max-w-3xl px-5 py-20"><ErrorState message="Template tidak ditemukan." /></div>;
  const t = q.data;
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
      <Link to="/templates" className="inline-flex items-center gap-1.5 text-sm text-charcoal/70 hover:text-charcoal" data-testid="detail-back"><ArrowLeft className="h-4 w-4" /> Katalog</Link>
      <div className="mt-8 grid gap-12 lg:grid-cols-[1.1fr_1fr]">
        {t ? <img src={`${t.thumbnail}&w=1000`} alt={`Template ${t.name}`} className="aspect-[4/5] w-full object-cover" /> : <Skeleton className="aspect-[4/5]" />}
        <div>
          <div className="flex items-center gap-3"><p className="label-caps">{t ? t.style : "Template"}</p>{t && <TierBadge tier={t.tier} testId="detail-tier" />}</div>
          <h1 data-testid="detail-title" className="mt-3 font-heading text-5xl tracking-tight">{t?.name ?? "…"}</h1>
          <p className="mt-2 text-xs text-charcoal/50">Versi {t?.version}</p>
          <p className="mt-6 max-w-lg leading-relaxed text-charcoal/75">
            Template ini menyusun sampul personal, informasi acara, galeri, RSVP, dan ucapan tamu dalam satu alur yang mengalir. Semua warna dan urutan bagian dapat diatur ulang dari editor.
          </p>
          {t && (
            <p className="mt-6 max-w-lg border-l-2 border-olive/60 bg-white/60 px-4 py-3 text-sm" data-testid="detail-tier-note">
              Paket minimum <strong>{TIER_LABEL[t.tier]}</strong> (mulai {formatIDR(packageByCode(t.tier).price)}).{" "}
              {t.tier === "basic" ? "Tersedia di semua paket." : t.tier === "premium" ? "Tersedia di paket Premium dan Exclusive." : "Termasuk paket Exclusive."}
            </p>
          )}
          {t&&offer(t).mode!=="package"&&<p className="mt-3 text-sm">Satuan · 1 desain · {offer(t).months} bulan · {offer(t).photos} foto · RSVP dan buku tamu. Edit gratis sebelum bayar.</p>}
          <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-charcoal/10 pt-6 text-sm">
            <div><dt className="text-charcoal/50">Kategori</dt><dd className="mt-1">{CATEGORIES.filter((c) => t?.categoryIds.includes(c.id)).map((c) => c.name).join(", ")}</dd></div>
            <div><dt className="text-charcoal/50">Palet</dt><dd className="mt-1 flex gap-1.5">{t?.palette.map((p) => <span key={p} className="h-5 w-5 rounded-full border border-charcoal/15" style={{ background: p }} />)}</dd></div>
            <div className="col-span-2"><dt className="text-charcoal/50">Kemampuan</dt><dd className="mt-2 flex flex-wrap gap-2">{t?.capabilities.map((c) => <span key={c} className="border border-charcoal/15 px-2 py-1 text-xs">{CAPS[c] ?? c}</span>)}</dd></div>
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to={`/preview/${slug}`} className={cn(buttonVariants({ size: "lg" }), "h-12 bg-charcoal px-6 text-ivory hover:bg-charcoal/90")} data-testid="detail-preview-btn">Pratinjau langsung</Link>
            {t&&offer(t).mode!=="package"&&<Link data-testid="single-buy" className={buttonVariants()} to={"/app/invitations/new?template="+slug+"&buy=single"}>Satuan · Rp{singlePrice(t).toLocaleString("id-ID")}</Link>}
            {t&&offer(t).mode!=="single"&&<Link to={`/app/invitations/new?template=${slug}`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 border-charcoal/25 bg-transparent px-6")} data-testid="detail-use-btn">Pilih paket</Link>}
          </div>
        </div>
      </div>
    </div>
  );
}

const DEVICES = { mobile: { w: 390, h: 760, icon: Smartphone, label: "Ponsel" }, tablet: { w: 768, h: 900, icon: Tablet, label: "Tablet" }, desktop: { w: 1200, h: 760, icon: Monitor, label: "Desktop" } } as const;
type Device = keyof typeof DEVICES;

export function DeviceFrame({ device, src, children }: { device: Device; src?: string; children?: React.ReactNode }) {
  const d = DEVICES[device];
  return (
    <div className="mx-auto overflow-hidden border-[8px] border-charcoal bg-white shadow-xl" style={{ width: `min(${d.w}px, 100%)`, height: `min(${d.h}px, 78vh)`, borderRadius: device === "desktop" ? 12 : 32 }} data-testid={`device-frame-${device}`}>
      {src ? (
        // Isolated iframe: template runtime never shares the dashboard component tree.
        <iframe title="Pratinjau undangan" src={src} className="h-full w-full border-0" sandbox="allow-scripts allow-same-origin allow-popups" loading="lazy" />
      ) : (
        <div className="relative h-full overflow-y-auto">{children}</div>
      )}
    </div>
  );
}

export function DeviceSwitcher({ value, onChange, testPrefix = "device" }: { value: Device; onChange: (d: Device) => void; testPrefix?: string }) {
  return (
    <div className="inline-flex border border-current/20" role="group" aria-label="Ukuran pratinjau">
      {(Object.keys(DEVICES) as Device[]).map((k) => {
        const D = DEVICES[k];
        return (
          <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k} aria-label={D.label} data-testid={`${testPrefix}-${k}`}
            className={cn("flex h-9 w-10 items-center justify-center transition-colors", value === k ? "bg-current/10" : "opacity-60 hover:opacity-100")}>
            <D.icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}

export function TemplatePreview() {
  const { slug } = useParams();
  const [device, setDevice] = useState<Device>("mobile");
  const [full, setFull] = useState(false);
  const q = useQuery({ queryKey: ["template", slug], queryFn: () => templateService.bySlug(slug!), retry: false });
  return (
    <div className={cn("min-h-svh bg-[#E9E6DD] text-charcoal", full && "fixed inset-0 z-[60] overflow-auto")}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/10 bg-ivory px-4 py-3 sm:px-6">
        <Link to={`/templates/${slug}`} className="inline-flex items-center gap-1.5 text-sm" data-testid="preview-back"><ArrowLeft className="h-4 w-4" /> Kembali</Link>
        <p className="flex items-center gap-2 font-heading text-lg" data-testid="preview-template-name">{q.data?.name ?? "Pratinjau"}{q.data && <TierBadge tier={q.data.tier} testId="preview-tier" />}</p>
        <div className="flex items-center gap-2">
          <DeviceSwitcher value={device} onChange={setDevice} testPrefix="preview-device" />
          <button type="button" onClick={() => setFull((f) => !f)} className="hidden h-9 w-9 items-center justify-center border border-charcoal/20 sm:flex" aria-label="Layar penuh" data-testid="preview-fullscreen">
            {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <Link to={`/templates/${slug}`} className={cn(buttonVariants({ size: "sm" }), "bg-charcoal text-ivory")} data-testid="preview-use-btn">Gunakan</Link>
        </div>
      </div>
      <div className="px-4 py-8">
        {q.isError ? <ErrorState message="Template tidak ditemukan." /> : <DeviceFrame device={device} src={`/render/template/${slug}`} />}
      </div>
    </div>
  );
}

// Bare runtime route consumed by the isolated iframe. No dashboard chrome.
export function RenderTemplate() {
  const { slug } = useParams();
  const q = useQuery({ queryKey: ["template", slug], queryFn: () => templateService.bySlug(slug!), retry: false });
  if (!q.data) return null;
  return <InvitationRenderer content={demoContentFor(q.data)} mode="preview" guestName="Bapak Joko Tingkir" />;
}
