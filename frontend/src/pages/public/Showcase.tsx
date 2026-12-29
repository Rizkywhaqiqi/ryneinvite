import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { cn } from "@/lib/utils";
import { formatIDR } from "@/lib/format";
import { CATEGORIES } from "@/config/site";
import { linksFor } from "@/features/sales/selection";
import { thumbnail } from "@/features/studio/manifest";
import type { PackagePlan, Template } from "@/types";

import { flagshipSlugs } from "@/features/studio/flagships";

const moments = [
  ["pernikahan", flagshipSlugs.story, "Dimas & Anisa"],
  ["khitanan", flagshipSlugs.alive, "Khitanan Arka"],
  ["ulang-tahun", flagshipSlugs.infinity, "Ulang Tahun Nara"],
] as const;

export default function Showcase({
  templates,
  plans,
}: {
  templates: Template[];
  plans: PackagePlan[];
}) {
  const [active, select] = useState(0);
  const [slug, , title] = moments[active];
  const choices = moments.map(([eventSlug, id]) => {
    const event = CATEGORIES.find((c) => c.slug === eventSlug)!;
    const list = templates.filter((t) => t.categoryIds.includes(event.id));
    return {
      event,
      t: list.find((t) => t.slug === id) ?? list[0],
      min: Math.min(
        ...plans
          .filter((p) => list.some((t) => t.tier === p.code))
          .map((p) => p.price),
      ),
    };
  });
  const { t, event, min } = choices[active];
  const plan = plans.find((p) => p.code === t?.tier);
  const catalog = "/categories/" + slug;
  const preview = t ? linksFor(t, slug).preview : catalog;
  return (
    <section className="overflow-hidden border-b border-charcoal/10">
      <div className="mx-auto grid max-w-7xl items-center gap-9 px-5 pt-9 pb-10 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-16">
        <div>
          <p className="label-caps">
            Undangan digital {event.name.toLowerCase()}
          </p>
          <h1
            data-testid="hero-title"
            className="mt-5 max-w-xl font-heading text-[clamp(2.6rem,5.3vw,4.7rem)] leading-[1.07] tracking-tight"
          >
            Hari bahagia Anda,
            <br />
            <em className="text-olive">dengan cara berbeda.</em>
          </h1>
          <p className="mt-5 max-w-md leading-relaxed text-charcoal/75 sm:text-lg">
            Coba desain dengan nama dan foto Anda. Bagikan lewat WhatsApp, lalu
            pantau siapa yang akan hadir.
          </p>
          <div
            data-testid="home-categories"
            role="group"
            aria-label="Jenis acara"
            className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm sm:gap-8"
          >
            {choices.map(({ event: c }, i) => (
              <button
                key={c.slug}
                data-testid={"home-category-" + c.slug}
                aria-pressed={active === i}
                onClick={() => select(i)}
                className="border-b-2 border-transparent py-2 text-charcoal/65 aria-pressed:border-olive aria-pressed:font-semibold aria-pressed:text-olive-dark"
              >
                {c.name}
              </button>
            ))}
          </div>
          <div
            className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1"
            aria-live="polite"
          >
            {Number.isFinite(min) && (
              <p>
                Mulai{" "}
                <strong className="text-xl font-medium">
                  {formatIDR(min)}
                </strong>
              </p>
            )}
            <p className="text-sm text-charcoal/70">
              Sekali bayar · 180 hari sejak terbit pertama
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2 sm:gap-3">
            <Link
              to={preview}
              data-testid="hero-cta-create"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 bg-charcoal px-5 text-ivory hover:bg-charcoal/90",
              )}
            >
              <Play className="size-4" />
              Coba demo
            </Link>
            <Link
              to={catalog}
              data-testid="hero-cta-templates"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-12 border-charcoal/25 bg-transparent px-4",
              )}
            >
              Lihat desain <ArrowRight className="size-4" />
            </Link>
          </div>
          <p className="mt-4 text-xs text-charcoal/65">
            Coba tanpa akun · Biaya layanan Rp0
          </p>
        </div>
        <div>
          <div className="relative isolate mx-auto aspect-[1.12] w-full max-w-[35rem]">
            {choices.map(({ t: item, event: c }, i) => {
              const side = (i - active + 3) % 3;
              return (
                item && (
                  <Link
                    key={c.slug}
                    aria-label={"Buka demo " + c.name}
                    data-testid={side ? undefined : "hero-preview-phone"}
                    to={linksFor(item, c.slug).preview}
                    className={cn(
                      "absolute top-[2%] left-[20%] h-[94%] w-[60%] overflow-hidden rounded-t-[50%_36%] bg-[#364f46] shadow-2xl ring-4 ring-ivory motion-safe:transition-transform motion-safe:duration-500",
                      side === 1
                        ? "translate-x-[28%] translate-y-[8%] rotate-[12deg]"
                        : side === 2
                          ? "-translate-x-[28%] translate-y-[8%] -rotate-[12deg]"
                          : "z-10 hover:-translate-y-2",
                    )}
                  >
                    <img
                      src={thumbnail(item, 640)}
                      alt=""
                      className="absolute inset-0 size-full object-cover"
                      fetchPriority={side ? "low" : "high"}
                    />
                    <span
                      className={cn(
                        "absolute inset-0 flex flex-col items-center justify-end gap-3 bg-gradient-to-t from-black/60 via-black/5 to-transparent pb-[14%] text-center text-ivory",
                        side && "bg-black/15",
                      )}
                    >
                      {!side && (
                        <>
                          <span className="text-[.6rem] uppercase tracking-[.25em]">
                            Undangan
                          </span>
                          <span className="font-heading text-[clamp(1.35rem,3vw,2.5rem)] leading-tight">
                            {title}
                          </span>
                          <span className="mt-1 border-b border-white/70 pb-1 text-xs">
                            Buka undangan
                          </span>
                        </>
                      )}
                    </span>
                  </Link>
                )
              );
            })}
          </div>
          <p aria-live="polite" className="relative mt-10 text-center text-sm">
            {t && plan && (
              <>
                {t.name} · {plan.name} ·{" "}
                <strong>{formatIDR(plan.price)}</strong>
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
