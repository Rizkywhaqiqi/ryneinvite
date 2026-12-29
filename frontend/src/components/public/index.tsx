import { signature } from "@/features/studio/signature";
import { flagshipSlugs } from "@/features/studio/flagships";
import { linksFor } from "@/features/sales/selection";
import { thumbnail } from "@/features/studio/manifest";
import { Favorite } from "@/features/shop/Shop";
import { Link } from "react-router-dom";
import { Check, ArrowUpRight } from "lucide-react";
import type { PackagePlan, Template } from "@/types";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CATEGORIES } from "@/config/site";
import { TierBadge } from "@/features/packages/TierBadge";

export function TemplateCard({
  t,
  tall = false,
  event,
}: {
  event?: string;
  t: Template;
  tall?: boolean;
}) {
  const links = linksFor(t, event);
  const cats = CATEGORIES.filter((c) => t.categoryIds.includes(c.id)).map(
    (c) => c.name,
  );
  return (
    <article data-testid={`template-card-${t.slug}`} className="group min-w-0">
      <Link
        to={links.detail}
        className="relative block overflow-hidden bg-sand-light"
        aria-label={`Lihat detail ${t.name}`}
      >
        <span className="absolute top-3 left-3 z-10">
          <TierBadge tier={t.tier} className="bg-ivory/95 text-charcoal border-charcoal/20" testId={`template-tier-${t.slug}`} />
        </span>
        <img
          src={thumbnail(t, 640, links.event.id)}
          alt={`Pratinjau template ${t.name}`}
          loading="lazy"
          decoding="async"
          className={cn(
            "w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]",
            t.manifest?.edition ? "aspect-[2/3] object-[50%_70%]" : tall ? "aspect-[3/4]" : "aspect-[4/5]",
          )}
        />
      </Link>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-xl">{t.name}</h3>
          <p className="mt-1 truncate text-xs text-charcoal/60">
            {t.style} · {event ? links.event.name : cats.length === CATEGORIES.length ? "Semua acara" : cats.slice(0, 2).join(", ")}
          </p>
        </div>
        <div className="flex shrink-0 gap-1 pt-1.5">
          {t.palette.map((p) => (
            <span
              key={p}
              className="h-3 w-3 rounded-full border border-charcoal/15"
              style={{ background: p }}
              aria-hidden
            />
          ))}
        </div>
      </div>
      <Favorite t={t} />
      {t.manifest?.edition && <p className="mt-3 text-sm text-charcoal/80">{signature[t.tier].detail}</p>}
      <div className="mt-3 flex gap-4 text-sm">
        <Link
          to={links.preview}
          data-testid={`template-preview-${t.slug}`}
          className="inline-flex items-center gap-1 text-olive-dark underline-offset-4 hover:underline"
        >
          Pratinjau <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        <Link
          to={links.detail}
          data-testid={`template-use-${t.slug}`}
          className="text-charcoal/70 underline-offset-4 hover:underline"
        >
          Detail
        </Link>
        {t.isNew && (
          <span className="ml-auto text-[0.65rem] font-semibold tracking-widest text-olive uppercase">
            Baru
          </span>
        )}
      </div>
    </article>
  );
}

export function PricingTable({
  plans,
  templates = [],
}: {
  plans: PackagePlan[];
  templates?: Template[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {plans.map((p) => {
        const demoSlug = flagshipSlugs[p.code];
        const demo = templates.find((t) => t.tier === p.code && t.slug === demoSlug) ?? templates.find((t) => t.tier === p.code);
        return (
          <div
            key={p.id}
            data-testid={`pricing-card-${p.code}`}
            className={cn(
              "flex min-w-0 flex-col border border-charcoal/15 p-5",
              p.highlighted && "bg-charcoal text-ivory",
            )}
          >
            <div className="flex min-h-16 flex-col gap-1">
              <h3 className="font-heading text-2xl">{p.name}</h3>
              {p.highlighted && (
                <span className="text-[0.65rem] font-semibold tracking-[0.18em] text-sand uppercase">
                  Rekomendasi
                </span>
              )}
            </div>
            <p className="min-h-12 text-sm italic">{p.tagline}</p>
            <p className="min-h-20 text-sm">{p.experience}</p>
            <div className="mt-4 text-xs">
              {p.price < p.regularPrice ? (
                <>
                  Peluncuran · <s>{formatIDR(p.regularPrice)}</s>
                </>
              ) : (
                "Harga reguler"
              )}
            </div>
            <p
              className="mt-1 font-heading text-3xl"
              data-testid={`pricing-price-${p.code}`}
            >
              {formatIDR(p.price)}
            </p>
            <p
              className={cn(
                "mt-1 text-sm",
                p.highlighted ? "text-ivory/60" : "text-charcoal/60",
              )}
            >
              180 hari sejak terbit · biaya layanan Rp0
            </p>
            <ul className="mt-8 flex-1 space-y-3 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <Check
                    className={cn(
                      "mt-0.5 h-4 w-4 shrink-0",
                      p.highlighted ? "text-sand" : "text-olive",
                    )}
                  />
                  {f}
                </li>
              ))}
            </ul>
            {demo && (
              <Link
                className="mt-6 py-2 text-center text-sm underline underline-offset-4"
                data-testid={"demo-" + p.code}
                to={linksFor(demo).preview}
              >
                Coba demo {p.name.slice(5)}
              </Link>
            )}
            <Link
              to={"/app/invitations/new?plan=" + p.code}
              data-testid={`pricing-cta-${p.code}`}
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-2 w-full",
                p.highlighted
                  ? "bg-sand text-charcoal hover:bg-sand/90"
                  : "bg-charcoal text-ivory hover:bg-charcoal/90",
              )}
            >
              Pilih {p.name.slice(5)}
            </Link>
          </div>
        );
      })}
    </div>
  );
}

export function FaqList({
  items,
  testPrefix = "faq",
}: {
  items: { q: string; a: string }[];
  testPrefix?: string;
}) {
  return (
    <div className="divide-y divide-charcoal/10 border-y border-charcoal/10">
      {items.map((it, i) => (
        <details
          key={it.q}
          className="group py-5"
          data-testid={`${testPrefix}-item-${i}`}
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium">
            {it.q}
            <span
              className="text-xl font-light text-olive transition-transform group-open:rotate-45"
              aria-hidden
            >
              +
            </span>
          </summary>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-charcoal/70">
            {it.a}
          </p>
        </details>
      ))}
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
}) {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 pb-10 sm:px-8 lg:pt-20">
      <p className="label-caps">{eyebrow}</p>
      <h1
        data-testid="page-title"
        className="mt-3 max-w-3xl font-heading text-4xl leading-[1.1] tracking-tight sm:text-5xl"
      >
        {title}
      </h1>
      {lead && (
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal/70">
          {lead}
        </p>
      )}
    </div>
  );
}

export function DraftNotice() {
  return (
    <p
      data-testid="legal-draft-notice"
      className="mb-8 border-l-2 border-warning bg-warning/10 px-4 py-3 text-sm text-warning"
    >
      <strong>DRAF</strong> — Dokumen ini masih berupa draf dan menunggu
      peninjauan oleh PT RYNEPROJECT CREATIVE LABS. Isi dapat berubah sebelum
      diberlakukan.
    </p>
  );
}
