import { offer,singlePrice } from "@/features/shop/rules";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ArrowLeft, ArrowRight, Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, Skeleton } from "@/components/shared";
import { categoryService, packageService, templateService } from "@/services/catalog";
import { invitationService } from "@/services/invitations";
import { useSession } from "@/hooks/useSession";
import { CATEGORIES } from "@/config/site";
import { formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";
import InvitationRenderer from "@/features/invitation-runtime/InvitationRenderer";
import { DeviceFrame } from "@/pages/public/TemplatePages";
import { CATEGORY_ICONS } from "@/pages/public/Home";
import { PackageCard, TierBadge } from "@/features/packages/components";
import { TIER_LABEL, canUseTemplate, packageByCode, tierRank, type TierCode } from "@/features/packages/tiers";
import type { Invitation, InvitationContent, Template } from "@/types";

const STEPS = ["Paket", "Jenis acara", "Template", "Info dasar", "Lokasi", "Pratinjau", "Checkout"];
const CHECKOUT_STEP = 6;
const DRAFT_KEY = "ryneinvite_wizard_draft_v2";

interface Draft { step: number; packageCode: TierCode | ""; categoryId: string; templateSlug: string; title: string; nameA: string; nameB: string; date: string; venue: string; address: string; invitationId: string | null }

function loadDraft(tpl: string | null): Draft {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (raw && !tpl) return JSON.parse(raw) as Draft;
  } catch { /* noop */ }
  // From the catalog: template preselected, package auto-set to its minimum tier, continue at "Info dasar".
  return { step: tpl ? 3 : 0, packageCode: "", categoryId: "", templateSlug: tpl ?? "", title: "", nameA: "", nameB: "", date: "", venue: "", address: "", invitationId: null };
}

export default function CreateWizard() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const s = useSession()!;
  const [d, setD] = useState<Draft>(()=>{const draft=loadDraft(params.get("template"));const code=params.get("plan");return code==="basic"||code==="premium"||code==="exclusive"?{...loadDraft(""),step:1,packageCode:code}:draft});
  const [maxStep, setMaxStep] = useState(d.step);
  const [error, setError] = useState("");
  const update = (patch: Partial<Draft>) => setD((prev) => { const n = { ...prev, ...patch }; try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(n)); } catch { /* noop */ } return n; });

  const cats = useQuery({ queryKey: ["categories"], queryFn: () => categoryService.list() });
  const tpls = useQuery({ queryKey: ["templates", "all"], queryFn: () => templateService.list({ pageSize: 200 }) });
  const plans = useQuery({ queryKey: ["packages-public"], queryFn: () => packageService.listPublic() });
  const single=params.get("buy")==="single"&&!!params.get("template")&&params.get("template")===d.templateSlug
 const all = (tpls.data?.items??[]).filter(t=>offer(t).mode!==(single?"package":"single"));
  const tpl = all.find((t) => t.slug === d.templateSlug);
  const pkgCode: TierCode = d.packageCode || tpl?.tier || "premium";
  const pkg = single&&tpl?{...packageByCode(pkgCode),name:"Satuan",price:singlePrice(tpl),activePeriodMonths:offer(tpl).months,photoLimit:offer(tpl).photos}:packageByCode(pkgCode);
  const categoryId = d.categoryId || tpl?.categoryIds[0] || "";
  const couple = ["cat-wedding", "cat-engagement"].includes(categoryId);
  const forCategory = all.filter((t) => !categoryId || t.categoryIds.includes(categoryId));
  const available = forCategory.filter((t) => canUseTemplate(pkgCode, t));
  const locked = forCategory.filter((t) => !canUseTemplate(pkgCode, t)).sort((a, b) => tierRank(a.tier) - tierRank(b.tier));

  const choosePackage = (code: TierCode) => {
    if (tpl && !canUseTemplate(code, tpl)) {
      update({ packageCode: code, templateSlug: "" });
      toast.info(`Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]} — silakan pilih template lain.`);
    } else update({ packageCode: code });
  };
  const upgradeTo = (t: Template) => {
    update({ packageCode: t.tier, templateSlug: t.slug, categoryId });
    toast.success(`Paket dinaikkan ke ${TIER_LABEL[t.tier]} — ${t.name} terpilih`);
  };

  const buildContent = (base: InvitationContent): InvitationContent => {
    const c = structuredClone(base);
    c.cover.title = d.title;
    if (couple) { c.organizer.mode = "couple"; c.organizer.groom.name = d.nameA; c.organizer.bride.name = d.nameB; }
    else { c.organizer.mode = "organizer"; c.organizer.organizerName = d.nameA; }
    c.schedules[0] = { ...c.schedules[0], title: couple ? "Akad / Pemberkatan" : "Acara utama", date: d.date, venueName: d.venue, address: d.address };
    c.cover.subtitle = d.date ? new Date(`${d.date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : c.cover.subtitle;
    return c;
  };

  const create = useMutation({
    mutationFn: async (): Promise<Invitation> => {
      let inv: Invitation;
      if (d.invitationId) {
        // Re-entry after going back: package/template changes are free while unpaid.
        inv = await invitationService.updateDraftSetup(d.invitationId, { single,packageCode: pkgCode, templateId: tpl!.id });
      } else {
        inv = await invitationService.create({ ownerId: s.userId, ownerName: s.name, templateId: tpl!.id, categoryId, title: d.title,single, packageCode: pkgCode });
      }
      return invitationService.updateContent(inv.id, buildContent(inv.content));
    },
    onSuccess: (inv) => { update({ invitationId: inv.id }); qc.invalidateQueries({ queryKey: ["invitations"] }); },
  });

  const validateStep = (step: number): string => {
    if (step === 1 && !categoryId) return "Pilih jenis acara.";
    if (step === 2 && !tpl) return "Pilih template.";
    if (step === 2 && tpl && !canUseTemplate(pkgCode, tpl)) return `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]}.`;
    if (step === 3 && d.title.trim().length < 3) return "Judul acara minimal 3 karakter.";
    if (step === 3 && !d.nameA.trim()) return couple ? "Nama mempelai pria wajib diisi." : "Nama penyelenggara wajib diisi.";
    return "";
  };

  const go = async (to: number) => { if(single&&to<3){nav("/templates/"+d.templateSlug);return}
    if (to > d.step) {
      for (let st = d.step; st < to; st++) {
        const e = validateStep(st);
        if (e) { setError(e); if (st !== d.step) update({ step: st }); return; }
      }
      // Single write when leaving the location step (no request per step change).
      if (d.step <= 4 && to >= 5) { try { await create.mutateAsync(); } catch (err) { setError((err as Error).message); return; } }
    }
    setError("");
    if (to === CHECKOUT_STEP) {
      const id = create.data?.id ?? d.invitationId;
      sessionStorage.removeItem(DRAFT_KEY);
      nav(`/app/invitations/${id}/editor`);
      return;
    }
    update({ step: to });
    setMaxStep((m) => Math.max(m, to));
  };

  const saveDraftAndExit = async () => {
    if (!tpl || d.title.trim().length < 3) { toast.info("Draf wizard disimpan di perangkat ini"); nav("/app/invitations"); return; }
    try {
      const inv = await create.mutateAsync();
      sessionStorage.removeItem(DRAFT_KEY);
      toast.success("Draf undangan tersimpan");
      nav(`/app/invitations/${inv.id}/editor`);
    } catch (err) { setError((err as Error).message); }
  };

  const previewContent = useMemo(() => (create.data ? create.data.content : null), [create.data]);
  const countFor = (code: TierCode) => all.filter((t) => canUseTemplate(code, t)).length;

  const templateTile = (t: Template, isLocked: boolean) => (
    <div key={t.id} className={cn("group border-2 p-2 transition-[border-color,opacity] duration-200", d.templateSlug === t.slug && !isLocked ? "border-olive" : "border-transparent")} data-testid={`wizard-template-tile-${t.slug}`}>
      <button type="button" disabled={isLocked} onClick={() => update({ templateSlug: t.slug, categoryId })} aria-pressed={d.templateSlug === t.slug} data-testid={`wizard-template-${t.slug}`} className="block w-full text-left disabled:cursor-default">
        <div className="relative overflow-hidden">
          <img src={`${t.thumbnail}&w=480`} alt="" className={cn("aspect-[4/3] w-full object-cover transition-[filter,transform] duration-300", isLocked ? "brightness-[0.82] saturate-[0.7]" : "group-hover:scale-[1.02]")} loading="lazy" />
          <span className="absolute top-2 left-2"><TierBadge tier={t.tier} locked={isLocked} testId={`wizard-template-tier-${t.slug}`} /></span>
          {isLocked && <span className="absolute inset-0 flex items-center justify-center"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-charcoal/75 text-ivory"><Lock className="h-4 w-4" /></span></span>}
        </div>
        <p className="mt-2 text-sm font-medium">{t.name}</p><p className="text-xs text-muted-foreground">{t.style}</p>
      </button>
      {isLocked && (
        <Button size="xs" variant="outline" className="mt-2" onClick={() => upgradeTo(t)} data-testid={`wizard-upgrade-${t.slug}`}>
          Naik ke {TIER_LABEL[t.tier]} · {formatIDR(packageByCode(t.tier).price)}
        </Button>
      )}
    </div>
  );

  return (
    <>
      <PageHeader eyebrow="Buat undangan" title="Langkah demi langkah" description="Pilih paket dulu — Anda langsung tahu harga dan template yang didapat."
        actions={<Button variant="outline" size="sm" onClick={() => void saveDraftAndExit()} data-testid="wizard-save-draft">Simpan draf &amp; keluar</Button>} />
      <ol className="mb-6 flex gap-1 overflow-x-auto pb-1" aria-label="Langkah">
        {STEPS.map((label, i) => (
          <li key={label} className="shrink-0">
            <button type="button" disabled={i > maxStep || i === CHECKOUT_STEP} onClick={() => void go(i)} data-testid={`wizard-step-${i}`} aria-current={d.step === i ? "step" : undefined}
              className={cn("flex items-center gap-2 border-b-2 px-3 py-2 text-xs", d.step === i ? "border-olive font-semibold" : i <= maxStep ? "border-border text-foreground" : "border-transparent text-muted-foreground")}>
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[0.65rem]", i < d.step ? "bg-olive text-white" : "border border-current")}>{i < d.step ? <Check className="h-3 w-3" /> : i + 1}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      {d.step > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-3 border border-border bg-card px-4 py-2.5 text-sm" data-testid="wizard-package-chip">
          <span className="text-muted-foreground">{single?"Satuan · "+tpl?.name:"Paket"}</span>{!single&&<TierBadge tier={pkgCode} />}
          <span className="font-mono" data-testid="wizard-package-chip-price">{formatIDR(pkg.price)}</span>
          <span className="text-xs text-muted-foreground">{pkg.activePeriodMonths} bulan · {pkg.photoLimit} foto</span>
          <button type="button" className="ml-auto text-xs text-olive underline underline-offset-4" onClick={() => single?nav("/templates/"+d.templateSlug):void go(0)} data-testid="wizard-change-package">Ganti paket</button>
        </div>
      )}

      <div className="min-h-[20rem]" data-testid={`wizard-panel-${d.step}`}>
        {d.step === 0 && (
          plans.isLoading || tpls.isLoading ? <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-80" />)}</div> : (
            <div className="grid gap-4 pt-3 md:grid-cols-3 md:items-start">
              {(plans.data ?? []).map((p) => <PackageCard key={p.id} p={p} selected={pkgCode === p.code} templateCount={countFor(p.code)} onSelect={() => choosePackage(p.code)} />)}
            </div>
          )
        )}
        {d.step === 1 && (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(cats.data ?? []).map((c) => {
              const I = CATEGORY_ICONS[c.icon] ?? Sparkles;
              return (
                <button key={c.id} type="button" onClick={() => update({ categoryId: c.id, templateSlug: tpl?.categoryIds.includes(c.id) ? d.templateSlug : "" })} aria-pressed={categoryId === c.id} data-testid={`wizard-category-${c.slug}`}
                  className={cn("flex items-start gap-3 border p-4 text-left transition-colors", categoryId === c.id ? "border-olive bg-accent" : "border-border bg-card hover:border-foreground/30")}>
                  <I className="mt-0.5 h-5 w-5 shrink-0 text-olive" /><span><span className="block text-sm font-medium">{c.name}</span><span className="mt-0.5 block text-xs text-muted-foreground">{c.description}</span></span>
                </button>
              );
            })}
          </div>
        )}
        {d.step === 2 && (
          <div className="space-y-10">
            <section aria-labelledby="tpl-available">
              <h2 id="tpl-available" className="mb-3 text-sm font-semibold" data-testid="wizard-available-heading">Tersedia di paket {pkg.name} <span className="font-normal text-muted-foreground">({available.length})</span></h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="wizard-available-grid">
                {available.map((t) => templateTile(t, false))}
              </div>
              {available.length === 0 && <p className="text-sm text-muted-foreground" data-testid="wizard-available-empty">Belum ada template untuk jenis acara ini di paket {pkg.name}.</p>}
            </section>
            {locked.length > 0 && (
              <section aria-labelledby="tpl-locked">
                <h2 id="tpl-locked" className="text-sm font-semibold" data-testid="wizard-locked-heading">Template paket lebih tinggi <span className="font-normal text-muted-foreground">({locked.length})</span></h2>
                <p className="mb-3 text-xs text-muted-foreground">Naik paket untuk membuka template ini — paket di wizard langsung diganti.</p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="wizard-locked-grid">
                  {locked.map((t) => templateTile(t, true))}
                </div>
              </section>
            )}
          </div>
        )}
        {d.step === 3 && (
          <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
            {tpl && <p className="text-xs text-muted-foreground sm:col-span-2" data-testid="wizard-selected-template">Template: <span className="font-medium text-foreground">{tpl.name}</span> · {CATEGORIES.find((c) => c.id === categoryId)?.name}</p>}
            <div className="sm:col-span-2"><Label htmlFor="w-title">Judul acara *</Label><Input id="w-title" value={d.title} onChange={(e) => update({ title: e.target.value })} placeholder={couple ? "Pernikahan Dimas & Anisa" : "Ulang Tahun ke-7 Kirana"} className="mt-1.5" data-testid="wizard-title" /></div>
            <div><Label htmlFor="w-a">{couple ? "Nama mempelai pria *" : "Nama penyelenggara *"}</Label><Input id="w-a" value={d.nameA} onChange={(e) => update({ nameA: e.target.value })} className="mt-1.5" data-testid="wizard-name-a" /></div>
            {couple && <div><Label htmlFor="w-b">Nama mempelai wanita</Label><Input id="w-b" value={d.nameB} onChange={(e) => update({ nameB: e.target.value })} className="mt-1.5" data-testid="wizard-name-b" /></div>}
            <div><Label htmlFor="w-date">Tanggal acara</Label><Input id="w-date" type="date" value={d.date} onChange={(e) => update({ date: e.target.value })} className="mt-1.5" data-testid="wizard-date" /></div>
          </div>
        )}
        {d.step === 4 && (
          <div className="grid max-w-2xl gap-4">
            <p className="text-sm text-muted-foreground">Detail lain (galeri, musik, amplop digital) dapat diatur di editor.</p>
            <div><Label htmlFor="w-venue">Nama tempat</Label><Input id="w-venue" value={d.venue} onChange={(e) => update({ venue: e.target.value })} className="mt-1.5" data-testid="wizard-venue" /></div>
            <div><Label htmlFor="w-address">Alamat</Label><Input id="w-address" value={d.address} onChange={(e) => update({ address: e.target.value })} className="mt-1.5" data-testid="wizard-address" /></div>
          </div>
        )}
        {d.step === 5 && (previewContent
          ? <div className="bg-muted py-6"><DeviceFrame device="mobile"><InvitationRenderer content={previewContent} mode="preview" guestName="Nama Tamu" compact /></DeviceFrame></div>
          : <Skeleton className="h-96" />)}
      </div>

      {error && <p role="alert" className="mt-4 text-sm text-destructive" data-testid="wizard-error">{error}</p>}
      <div className="mt-8 flex justify-between border-t border-border pt-5">
        <Button variant="outline" disabled={d.step === 0} onClick={() => void go(d.step - 1)} data-testid="wizard-back"><ArrowLeft className="h-4 w-4" />Kembali</Button>
        <Button onClick={() => void go(d.step + 1)} disabled={create.isPending} data-testid="wizard-next">{d.step === 5 ? "Buka editor" : "Lanjut"}<ArrowRight className="h-4 w-4" /></Button>
      </div>
    </>
  );
}
