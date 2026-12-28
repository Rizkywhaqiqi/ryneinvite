import { baseFor } from "@/features/invitation-runtime/demo";
import { readTrial, trialTitle, clearTrial } from "@/features/sales/selection";
import { thumbnail } from "@/features/studio/manifest";

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ArrowLeft, ArrowRight, Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, Skeleton } from "@/components/shared";
import {
  categoryService,
  packageService,
  templateService,
} from "@/services/catalog";
import { invitationService } from "@/services/invitations";
import { useSession } from "@/hooks/useSession";
import { CATEGORIES } from "@/config/site";
import { formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";
import InvitationRenderer from "@/features/invitation-runtime/InvitationRenderer";
import { DeviceFrame } from "@/pages/public/TemplatePages";
import { CATEGORY_ICONS } from "@/config/categoryIcons";
import { PackageCard, TierBadge } from "@/features/packages/components";
import {
  TIER_LABEL,
  canUseTemplate,
  packageByCode,
  tierRank,
  type TierCode,
} from "@/features/packages/tiers";
import type { Invitation, InvitationContent, Template } from "@/types";

const STEPS = [
  "Paket",
  "Jenis acara",
  "Template",
  "Info dasar",
  "Lokasi",
  "Pratinjau",
  "Editor",
];
const EDITOR_STEP = 6;

interface Draft {
  step: number;
  packageCode: TierCode | "";
  categoryId: string;
  templateSlug: string;
  title: string;
  nameA: string;
  nameB: string;
  date: string;
  venue: string;
  address: string;
  image: string;
}

function loadDraft(key: string, params: URLSearchParams): Draft {
  const slug = params.get("template") ?? "";
  const plan = params.get("plan");
  const fromPlan =
    plan === "essential" ||
    plan === "alive" ||
    plan === "story" ||
    plan === "beyond" ||
    plan === "infinity";
  const cat = CATEGORIES.find((c) => c.slug === params.get("event"));
  const trial = readTrial(location.pathname + location.search);
  if (!trial) {
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) return JSON.parse(saved) as Draft;
    } catch {
      /* Optional temporary storage */
    }
  }
  return {
    step: slug ? 3 : fromPlan ? 1 : 0,
    packageCode: fromPlan ? plan : "",
    categoryId: slug && cat ? cat.id : "",
    templateSlug: slug,
    title: trial && cat ? trialTitle(trial, cat.id, cat.name) : "",
    nameA: trial?.nameA ?? "",
    nameB: trial?.nameB ?? "",
    image: trial?.image ?? "",
    date: trial?.date ?? "",
    venue: "",
    address: "",
  };
}

export default function CreateWizard() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const s = useSession()!;
  const [key] = useState(
    () =>
      "ryne:wizard:" +
      s.userId +
      ":" +
      new URLSearchParams({
        template: params.get("template") ?? "",
        event: params.get("event") ?? "",
        plan: params.get("plan") ?? "",
      }),
  );
  const [d, setD] = useState<Draft>(() => loadDraft(key, params));
  const [persisted, setPersisted] = useState(true);
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(d));
      clearTrial();
      setPersisted(true);
    } catch {
      setPersisted(false);
    }
  }, [d, key]);
  const [maxStep, setMaxStep] = useState(d.step);
  const [error, setError] = useState("");
  const update = (patch: Partial<Draft>) =>
    setD((prev) => ({ ...prev, ...patch }));
  const cats = useQuery({
    queryKey: ["categories"],
    queryFn: () => categoryService.list(),
  });
  const tpls = useQuery({
    queryKey: ["templates", "published"],
    queryFn: templateService.published,
  });
  const plans = useQuery({
    queryKey: ["packages-public"],
    queryFn: () => packageService.listPublic(),
  });
  const all = tpls.data ?? [];
  const tpl = all.find((t) => t.slug === d.templateSlug);
  const pkgCode: TierCode = d.packageCode || tpl?.tier || "alive";
  const pkg = packageByCode(pkgCode);
  const categoryId =
    tpl && !tpl.categoryIds.includes(d.categoryId)
      ? tpl.categoryIds[0]
      : d.categoryId;
  const couple = ["cat-wedding", "cat-engagement"].includes(categoryId);
  const forCategory = all.filter(
    (t) => !categoryId || t.categoryIds.includes(categoryId),
  );
  const available = forCategory.filter((t) => canUseTemplate(pkgCode, t));
  const locked = forCategory
    .filter((t) => !canUseTemplate(pkgCode, t))
    .sort((a, b) => tierRank(a.tier) - tierRank(b.tier));

  const choosePackage = (code: TierCode) => {
    if (tpl && !canUseTemplate(code, tpl)) {
      update({ packageCode: code, templateSlug: "" });
      toast.info(
        `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]} — silakan pilih template lain.`,
      );
    } else update({ packageCode: code });
  };
  const upgradeTo = (t: Template) => {
    update({ packageCode: t.tier, templateSlug: t.slug, categoryId });
    toast.success(
      `Paket dinaikkan ke ${TIER_LABEL[t.tier]} — ${t.name} terpilih`,
    );
  };

  const buildContent = (base: InvitationContent): InvitationContent => {
    const c = structuredClone(base);
    c.cover.title = d.title.trim();
    if (d.image) c.cover.image = d.image;
    if (couple) {
      c.organizer.mode = "couple";
      c.organizer.groom.name = d.nameA;
      c.organizer.bride.name = d.nameB;
    } else {
      c.organizer.mode = "organizer";
      c.organizer.organizerName = d.nameA;
    }
    c.schedules[0] = {
      ...c.schedules[0],
      title:
        categoryId === "cat-wedding" ? "Akad / Pemberkatan" : "Acara utama",
      date: d.date,
      venueName: d.venue,
      address: d.address,
    };
    c.cover.subtitle = d.date
      ? new Date(`${d.date}T00:00:00`).toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : c.cover.subtitle;
    return c;
  };

  const create = useMutation({
    mutationFn: async (): Promise<Invitation> => {
      if (!tpl || !categoryId)
        throw Error("Pilih acara dan template terlebih dahulu.");
      return invitationService.create({
        ownerId: s.userId,
        ownerName: s.name,
        templateId: tpl.id,
        categoryId,
        title: d.title.trim(),
        packageCode: pkgCode,
        content: buildContent(baseFor(tpl, categoryId)),
      });
    },
    onSuccess: (inv) => {
      try {
        sessionStorage.removeItem(key);
        clearTrial();
      } catch {
        /* optional */
      }
      void qc.invalidateQueries({ queryKey: ["invitations"] });
      nav(`/app/invitations/${inv.id}/editor`, { replace: true });
    },
    onError: (e: Error) => setError(e.message),
  });

  const validateStep = (step: number): string => {
    if (step === 1 && !categoryId) return "Pilih jenis acara.";
    if (step === 2 && !tpl) return "Pilih template.";
    if (step === 2 && tpl && !canUseTemplate(pkgCode, tpl))
      return `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]}.`;
    if (step === 3 && d.title.trim().length < 3)
      return "Judul acara minimal 3 karakter.";
    if (step === 3 && !d.nameA.trim())
      return couple ? "Nama mempelai pria wajib diisi." : "Nama wajib diisi.";
    return "";
  };

  const go = async (to: number) => {
    if (to > d.step) {
      for (let st = d.step; st < to; st++) {
        const e = validateStep(st);
        if (e) {
          setError(e);
          if (st !== d.step) update({ step: st });
          return;
        }
      }
    }
    setError("");
    if (to === EDITOR_STEP) {
      create.mutate();
      return;
    }
    update({ step: to });
    setMaxStep((m) => Math.max(m, to));
  };

  const saveDraftAndExit = () => {
    if (!tpl || d.title.trim().length < 3) {
      if (!persisted) {
        setError("Penyimpanan browser penuh. Lengkapi judul lalu simpan draf.");
        return;
      }
      toast.info("Draf sementara tersimpan di tab ini");
      nav("/app/invitations");
      return;
    }
    create.mutate();
  };

  const previewContent =
    d.step === 5 && tpl ? buildContent(baseFor(tpl, categoryId)) : null;
  if (tpls.isPending) return <Skeleton className="h-96" />;
  if (tpls.isError)
    return <p role="alert">Katalog gagal dimuat. Coba muat ulang.</p>;
  if (d.step >= 3 && (!tpl || !canUseTemplate(pkgCode, tpl)))
    return (
      <Button onClick={() => update({ step: 2, templateSlug: "" })}>
        Desain tidak tersedia. Pilih desain lain
      </Button>
    );
  const countFor = (code: TierCode) =>
    all.filter((t) => canUseTemplate(code, t)).length;

  const templateTile = (t: Template, isLocked: boolean) => (
    <div
      key={t.id}
      className={cn(
        "group border-2 p-2 transition-[border-color,opacity] duration-200",
        d.templateSlug === t.slug && !isLocked
          ? "border-olive"
          : "border-transparent",
      )}
      data-testid={`wizard-template-tile-${t.slug}`}
    >
      <button
        type="button"
        disabled={isLocked}
        onClick={() => update({ templateSlug: t.slug, categoryId })}
        aria-pressed={d.templateSlug === t.slug}
        data-testid={`wizard-template-${t.slug}`}
        className="block w-full text-left disabled:cursor-default"
      >
        <div className="relative overflow-hidden">
          <img
            src={thumbnail(t, 480, categoryId)}
            alt=""
            className={cn(
              "aspect-[4/3] w-full object-cover transition-[filter,transform] duration-300",
              isLocked
                ? "brightness-[0.82] saturate-[0.7]"
                : "group-hover:scale-[1.02]",
            )}
            loading="lazy"
          />
          <span className="absolute top-2 left-2">
            <TierBadge
              tier={t.tier}
              locked={isLocked}
              testId={`wizard-template-tier-${t.slug}`}
            />
          </span>
          {isLocked && (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-charcoal/75 text-ivory">
                <Lock className="h-4 w-4" />
              </span>
            </span>
          )}
        </div>
        <p className="mt-2 text-sm font-medium">{t.name}</p>
        <p className="text-xs text-muted-foreground">{t.style}</p>
      </button>
      {isLocked && (
        <Button
          size="xs"
          variant="outline"
          className="mt-2"
          onClick={() => upgradeTo(t)}
          data-testid={`wizard-upgrade-${t.slug}`}
        >
          Naik ke {TIER_LABEL[t.tier]} ·{" "}
          {formatIDR(packageByCode(t.tier).price)}
        </Button>
      )}
    </div>
  );

  return (
    <>
      <PageHeader
        eyebrow="Buat undangan"
        title="Langkah demi langkah"
        description="Periksa paket dan lengkapi acara. Anda bisa mengubah detail di editor."
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={create.isPending}
            onClick={saveDraftAndExit}
            data-testid="wizard-save-draft"
          >
            Simpan draf &amp; keluar
          </Button>
        }
      />
      <ol className="mb-6 flex gap-1 overflow-x-auto pb-1" aria-label="Langkah">
        {STEPS.map((label, i) => (
          <li key={label} className="shrink-0">
            <button
              type="button"
              disabled={i > maxStep || i === EDITOR_STEP}
              onClick={() => void go(i)}
              data-testid={`wizard-step-${i}`}
              aria-current={d.step === i ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 border-b-2 px-3 py-2 text-xs",
                d.step === i
                  ? "border-olive font-semibold"
                  : i <= maxStep
                    ? "border-border text-foreground"
                    : "border-transparent text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full text-[0.65rem]",
                  i < d.step ? "bg-olive text-white" : "border border-current",
                )}
              >
                {i < d.step ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      {d.step > 0 && (
        <div
          className="mb-6 flex flex-wrap items-center gap-3 border border-border bg-card px-4 py-2.5 text-sm"
          data-testid="wizard-package-chip"
        >
          <span className="text-muted-foreground">Paket</span>
          <TierBadge tier={pkgCode} />
          <span className="font-mono" data-testid="wizard-package-chip-price">
            {formatIDR(pkg.price)}
          </span>
          <span className="text-xs text-muted-foreground">
            180 hari · {pkg.photoLimit} foto
          </span>
          <button
            type="button"
            className="ml-auto text-xs text-olive underline underline-offset-4"
            onClick={() => void go(0)}
            data-testid="wizard-change-package"
          >
            Ganti paket
          </button>
        </div>
      )}

      <div className="min-h-[20rem]" data-testid={`wizard-panel-${d.step}`}>
        {d.step === 0 &&
          (plans.isLoading || tpls.isLoading ? (
            <div className="grid gap-4 md:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-80" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 pt-3 md:grid-cols-3 md:items-start">
              {(plans.data ?? []).map((p) => (
                <PackageCard
                  key={p.id}
                  p={p}
                  selected={pkgCode === p.code}
                  templateCount={countFor(p.code)}
                  onSelect={() => choosePackage(p.code)}
                />
              ))}
            </div>
          ))}
        {d.step === 1 && (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(cats.data ?? []).map((c) => {
              const I = CATEGORY_ICONS[c.icon] ?? Sparkles;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    update({
                      categoryId: c.id,
                      templateSlug: tpl?.categoryIds.includes(c.id)
                        ? d.templateSlug
                        : "",
                    })
                  }
                  aria-pressed={categoryId === c.id}
                  data-testid={`wizard-category-${c.slug}`}
                  className={cn(
                    "flex items-start gap-3 border p-4 text-left transition-colors",
                    categoryId === c.id
                      ? "border-olive bg-accent"
                      : "border-border bg-card hover:border-foreground/30",
                  )}
                >
                  <I className="mt-0.5 h-5 w-5 shrink-0 text-olive" />
                  <span>
                    <span className="block text-sm font-medium">{c.name}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {c.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {d.step === 2 && (
          <div className="space-y-10">
            <section aria-labelledby="tpl-available">
              <h2
                id="tpl-available"
                className="mb-3 text-sm font-semibold"
                data-testid="wizard-available-heading"
              >
                Tersedia di paket {pkg.name}{" "}
                <span className="font-normal text-muted-foreground">
                  ({available.length})
                </span>
              </h2>
              <div
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                data-testid="wizard-available-grid"
              >
                {available.map((t) => templateTile(t, false))}
              </div>
              {available.length === 0 && (
                <p
                  className="text-sm text-muted-foreground"
                  data-testid="wizard-available-empty"
                >
                  Belum ada template untuk jenis acara ini di paket {pkg.name}.
                </p>
              )}
            </section>
            {locked.length > 0 && (
              <section aria-labelledby="tpl-locked">
                <h2
                  id="tpl-locked"
                  className="text-sm font-semibold"
                  data-testid="wizard-locked-heading"
                >
                  Template paket lebih tinggi{" "}
                  <span className="font-normal text-muted-foreground">
                    ({locked.length})
                  </span>
                </h2>
                <p className="mb-3 text-xs text-muted-foreground">
                  Naik paket untuk membuka template ini — paket di wizard
                  langsung diganti.
                </p>
                <div
                  className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  data-testid="wizard-locked-grid"
                >
                  {locked.map((t) => templateTile(t, true))}
                </div>
              </section>
            )}
          </div>
        )}
        {d.step === 3 && (
          <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
            {tpl && (
              <p
                className="text-xs text-muted-foreground sm:col-span-2"
                data-testid="wizard-selected-template"
              >
                Template:{" "}
                <span className="font-medium text-foreground">{tpl.name}</span>{" "}
                · {CATEGORIES.find((c) => c.id === categoryId)?.name}
              </p>
            )}
            <div className="sm:col-span-2">
              <Label htmlFor="w-title">Judul acara *</Label>
              <Input
                id="w-title"
                value={d.title}
                onChange={(e) => update({ title: e.target.value })}
                placeholder={
                  couple
                    ? "Dimas & Anisa"
                    : categoryId === "cat-khitanan"
                      ? "Khitanan Arka"
                      : categoryId === "cat-birthday"
                        ? "Ulang Tahun Kirana"
                        : "Judul acara"
                }
                className="mt-1.5"
                data-testid="wizard-title"
              />
            </div>
            <div>
              <Label htmlFor="w-a">
                {couple
                  ? "Nama mempelai pria *"
                  : "Nama yang dirayakan atau penyelenggara *"}
              </Label>
              <Input
                id="w-a"
                value={d.nameA}
                onChange={(e) => update({ nameA: e.target.value })}
                className="mt-1.5"
                data-testid="wizard-name-a"
              />
            </div>
            {couple && (
              <div>
                <Label htmlFor="w-b">Nama mempelai wanita</Label>
                <Input
                  id="w-b"
                  value={d.nameB}
                  onChange={(e) => update({ nameB: e.target.value })}
                  className="mt-1.5"
                  data-testid="wizard-name-b"
                />
              </div>
            )}
            <div>
              <Label htmlFor="w-date">Tanggal acara</Label>
              <Input
                id="w-date"
                type="date"
                value={d.date}
                onChange={(e) => update({ date: e.target.value })}
                className="mt-1.5"
                data-testid="wizard-date"
              />
            </div>
          </div>
        )}
        {d.step === 4 && (
          <div className="grid max-w-2xl gap-4">
            <p className="text-sm text-muted-foreground">
              Detail lain (galeri, musik, amplop digital) dapat diatur di
              editor.
            </p>
            <div>
              <Label htmlFor="w-venue">Nama tempat</Label>
              <Input
                id="w-venue"
                value={d.venue}
                onChange={(e) => update({ venue: e.target.value })}
                className="mt-1.5"
                data-testid="wizard-venue"
              />
            </div>
            <div>
              <Label htmlFor="w-address">Alamat</Label>
              <Input
                id="w-address"
                value={d.address}
                onChange={(e) => update({ address: e.target.value })}
                className="mt-1.5"
                data-testid="wizard-address"
              />
            </div>
          </div>
        )}
        {d.step === 5 &&
          (previewContent ? (
            <div className="bg-muted py-6">
              <DeviceFrame device="mobile">
                <InvitationRenderer
                  content={previewContent}
                  mode="preview"
                  guestName="Nama Tamu"
                  compact
                />
              </DeviceFrame>
            </div>
          ) : (
            <Skeleton className="h-96" />
          ))}
      </div>

      {!persisted && (
        <p role="alert">
          Perubahan sementara belum tersimpan. Jangan muat ulang tab ini.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-4 text-sm text-destructive"
          data-testid="wizard-error"
        >
          {error}
        </p>
      )}
      <div className="mt-8 flex justify-between border-t border-border pt-5">
        <Button
          variant="outline"
          disabled={d.step === 0}
          onClick={() => void go(d.step - 1)}
          data-testid="wizard-back"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Button>
        <Button
          onClick={() => void go(d.step + 1)}
          disabled={create.isPending}
          data-testid="wizard-next"
        >
          {d.step === 5 ? "Buka editor" : "Lanjut"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </>
  );
}
