import { record } from "@/features/sales/metrics";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { categoryService, templateService } from "@/services/catalog";
import { TemplateCard, PageIntro } from "@/components/public";
import {
  SearchInput,
  EmptyState,
  Skeleton,
  Pagination,
} from "@/components/shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORIES, COLOR_FILTERS, STYLE_FILTERS } from "@/config/site";
import { useDebounced } from "@/hooks/useDebounced";
import { cn } from "@/lib/utils";
import {
  TIER_LABEL,
  TIER_ORDER,
  type TierCode,
} from "@/features/packages/tiers";

const SORTS: Record<string, string> = {
  featured: "Unggulan",
  newest: "Terbaru",
  oldest: "Terlama",
  name: "Nama A–Z",
};

export default function Templates() {
  const { slug } = useParams();
  useEffect(() => record("catalog"), [slug]);
  const [more, toggle] = useState(false);
  const [buy, setBuy] = useState("all");
  const [search, setSearch] = useState("");
  const [style, setStyle] = useState("all");
  const [color, setColor] = useState("all");
  const [tier, setTier] = useState<"all" | TierCode>("all");
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [slug]);
  const debounced = useDebounced(search, 400);
  const cat = useQuery({
    queryKey: ["category", slug],
    queryFn: () => categoryService.bySlug(slug!),
    enabled: !!slug,
    retry: false,
  });

  const params = {
    buy,
    categorySlug: slug,
    search: debounced,
    filters: { style, color, tier },
    sort,
    dir: sort === "featured" ? ("desc" as const) : ("asc" as const),
    page,
    pageSize: 9,
  };
  const q = useQuery({
    queryKey: ["templates", params],
    queryFn: () => templateService.list(params),
  });

  const reset = () => {
    setBuy("all");
    setSearch("");
    setStyle("all");
    setColor("all");
    setTier("all");
    setPage(1);
  };
  const sorted = q.data?.items ?? [];

  return (
    <>
      <PageIntro
        eyebrow={slug ? "Kategori" : "Katalog template"}
        title={
          slug
            ? (cat.data?.name ?? "Kategori")
            : "Temukan desain yang terasa seperti Anda."
        }
        lead={
          slug
            ? cat.data?.description
            : "Coba nama, tanggal, dan foto di pratinjau tanpa login. Harga menunjukkan paket termurah yang bisa memakai desain ini. Paket lebih tinggi juga bisa memakainya."
        }
      />
      <div className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div
          className="mb-6 flex gap-2 overflow-x-auto pb-2"
          role="list"
          aria-label="Kategori"
        >
          <Link
            to="/templates"
            className="shrink-0 border border-charcoal/20 px-3.5 py-1.5 text-xs hover:border-charcoal aria-[current=page]:bg-charcoal aria-[current=page]:text-ivory"
            aria-current={!slug ? "page" : undefined}
            data-testid="catalog-cat-all"
          >
            Semua
          </Link>
          {CATEGORIES.toSorted(
            (a, b) => Number(b.slug === slug) - Number(a.slug === slug),
          ).map((c) => (
            <Link
              key={c.id}
              to={`/categories/${c.slug}`}
              className="shrink-0 border border-charcoal/20 px-3.5 py-1.5 text-xs hover:border-charcoal aria-[current=page]:bg-charcoal aria-[current=page]:text-ivory"
              aria-current={slug === c.slug ? "page" : undefined}
              data-testid={`catalog-cat-${c.slug}`}
            >
              {c.name}
            </Link>
          ))}
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {[
            ["all", "Semua"],
            ["fav", "Favorit"],
          ].map(([k, v]) => (
            <button
              key={k}
              aria-pressed={buy === k}
              className="rounded-full border px-4 py-2 text-sm aria-pressed:bg-charcoal aria-pressed:text-ivory"
              onClick={() => {
                setBuy(k);
                setPage(1);
              }}
            >
              {v}
            </button>
          ))}
          <button
            aria-expanded={more}
            className="ml-auto border px-3 py-2 text-sm lg:hidden"
            onClick={() => toggle(!more)}
          >
            {more ? "Tutup filter" : "Filter & urutkan"}
          </button>
        </div>
        <div
          className="flex flex-col gap-3 border-y border-charcoal/10 py-4 lg:flex-row lg:flex-wrap lg:items-center"
          data-testid="catalog-filters"
        >
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Cari template..."
            testId="catalog-search"
          />
          <div
            className={cn(
              "flex-col gap-3 lg:flex lg:flex-row lg:flex-wrap lg:items-center",
              more ? "flex" : "hidden",
            )}
          >
            <Select
              value={style}
              onValueChange={(v) => {
                setStyle(v);
                setPage(1);
              }}
            >
              <SelectTrigger
                className="h-10 w-full bg-white lg:w-44"
                data-testid="catalog-style-filter"
              >
                <SelectValue>
                  {(v) => (v === "all" ? "Semua gaya" : (v as string))}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua gaya</SelectItem>
                {STYLE_FILTERS.slice(1).map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div
              className="flex flex-wrap items-center gap-y-2"
              role="group"
              aria-label="Filter paket"
              data-testid="catalog-tier-filter"
            >
              {(["all", ...TIER_ORDER] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={tier === k}
                  onClick={() => {
                    setTier(k);
                    setPage(1);
                  }}
                  data-testid={`catalog-tier-${k}`}
                  className={cn(
                    "-ml-px h-9 border px-3 text-xs transition-colors first:ml-0",
                    tier === k
                      ? "relative z-10 border-charcoal bg-charcoal text-ivory"
                      : "border-charcoal/20 bg-white hover:border-charcoal/50",
                  )}
                >
                  {k === "all" ? "Semua paket" : TIER_LABEL[k]}
                </button>
              ))}
            </div>
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter warna"
            >
              <button
                type="button"
                onClick={() => {
                  setColor("all");
                  setPage(1);
                }}
                className={cn(
                  "h-8 border px-2.5 text-xs",
                  color === "all" ? "border-charcoal" : "border-charcoal/20",
                )}
                data-testid="catalog-color-all"
              >
                Semua warna
              </button>
              {COLOR_FILTERS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  aria-label={c.label}
                  aria-pressed={color === c.hex}
                  onClick={() => {
                    setColor(c.hex);
                    setPage(1);
                  }}
                  data-testid={`catalog-color-${c.hex.slice(1)}`}
                  className={cn(
                    "h-8 w-8 rounded-full border-2 transition-transform",
                    color === c.hex
                      ? "scale-110 border-charcoal"
                      : "border-white",
                  )}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
            <div className="lg:ml-auto">
              <Select
                value={sort}
                onValueChange={(v) => {
                  setPage(1);
                  setSort(v);
                }}
              >
                <SelectTrigger
                  className="h-10 w-full bg-white lg:w-40"
                  data-testid="catalog-sort"
                >
                  <SelectValue>{(v) => SORTS[v as string]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SORTS).map(([k, l]) => (
                    <SelectItem key={k} value={k}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <div className="mt-6">
          {q.isError || cat.isError ? (
            <p role="alert">
              Katalog tidak tersedia.{" "}
              <Link to="/templates" className="underline">
                Buka semua desain
              </Link>
            </p>
          ) : q.isLoading ? (
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="aspect-[4/5]" />
              ))}
            </div>
          ) : sorted.length === 0 ? (
            <EmptyState
              title="Tidak ada template yang cocok"
              description="Coba ubah kata kunci atau filter Anda."
              action={
                <button
                  className="text-sm text-olive underline"
                  onClick={reset}
                  data-testid="catalog-reset"
                >
                  Atur ulang filter
                </button>
              }
            />
          ) : (
            <div
              className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3"
              data-testid="catalog-grid"
            >
              {sorted.map((t) => (
                <TemplateCard key={t.id} t={t} event={slug} />
              ))}
            </div>
          )}
          {q.data && (
            <Pagination
              page={q.data.page}
              totalPages={q.data.totalPages}
              total={q.data.total}
              onPage={setPage}
              testId="catalog-pagination"
            />
          )}
        </div>
      </div>
    </>
  );
}
