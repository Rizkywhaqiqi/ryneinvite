import { read } from "@/features/shop/rules";
// Public catalog services: categories, templates, packages, public content.
import type { Category, PackagePlan, Template } from "@/types";
import { CATEGORIES, refreshPlan, PACKAGES } from "@/config/site";
import { db } from "./mock/store";
import { processList } from "./mock/engine";
import { MockApiError, ok } from "./api/base";
import type { ListQuery, Paginated } from "@/types";

export const categoryService = {
  list(): Promise<Category[]> {
    return ok(
      CATEGORIES.filter((c) => c.status === "active").sort(
        (a, b) => a.order - b.order,
      ),
    );
  },
  bySlug(slug: string): Promise<Category> {
    const c = CATEGORIES.find((x) => x.slug === slug);
    if (!c) throw new MockApiError(404, "Kategori tidak ditemukan.");
    return ok(c);
  },
};

export const templateService = {
  list(
    q: ListQuery & { buy?: string; categorySlug?: string } = {},
  ): Promise<Paginated<Template>> {
    let items = db.templates.filter((t) => t.status === "published");
    if (q.buy === "fav")
      items = items.filter((t) => read<string[]>("fav", []).includes(t.id));
    if (q.categorySlug) {
      const cat = CATEGORIES.find((c) => c.slug === q.categorySlug);
      items = cat ? items.filter((t) => t.categoryIds.includes(cat.id)) : [];
    }
    if (q.filters?.style && q.filters.style !== "all")
      items = items.filter((t) => t.style === q.filters!.style);
    if (q.filters?.color && q.filters.color !== "all") {
      items = items.filter((t) =>
        t.palette.some(
          (p) => p.toLowerCase() === q.filters!.color!.toLowerCase(),
        ),
      );
    }
    if (q.filters?.tier && q.filters.tier !== "all")
      items = items.filter((t) => t.tier === q.filters!.tier);
    if (q.filters?.featured === "true") items = items.filter((t) => t.featured);
    if (q.filters?.new === "true") items = items.filter((t) => t.isNew);
    if (q.sort === "newest")
      items = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (q.sort === "oldest")
      items = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return ok(
      processList(items, { ...q, search: q.search }, ["name", "style"]),
    );
  },
  async published(): Promise<Template[]> {
    const first = await templateService.list({ pageSize: 100 });
    const items = [...first.items];
    for (let page = 2; page <= first.totalPages; page++)
      items.push(
        ...(await templateService.list({ pageSize: 100, page })).items,
      );
    return items;
  },
  // Read-only legacy demos stay available without re-opening them for purchase.
  preview(slug: string): Promise<Template> {
    const legacy = db.templates.find(t => t.slug === slug && t.id.startsWith("ryne-")
      && !t.series && !t.manifest?.edition && t.status === "archived");
    return legacy ? ok(legacy) : templateService.bySlug(slug);
  },
  bySlug(slug: string): Promise<Template> {
    // Keep shared Studio URLs valid after a new version is published.
    const version = db.templates.find((x) => x.slug === slug);
    const t = version?.series
      ? db.templates.find(
          (x) => x.series === version.series && x.status === "published",
        )
      : version?.status === "published"
        ? version
        : undefined;
    if (!t) throw new MockApiError(404, "Template tidak ditemukan.");
    return ok(t);
  },
};

// Public packages: regular price only. referralPrice never leaves the admin scope.
export const packageService = {
  listPublic(): Promise<PackagePlan[]> {
    return ok(
      PACKAGES.map(refreshPlan)
        .filter((p) => p.status === "active")
        .sort((a, b) => a.order - b.order),
    );
  },
};

export const contentService = {
  blocks(): Promise<{ [key: string]: string }> {
    const out: { [key: string]: string } = {};
    for (const b of db.content) out[b.key] = b.body;
    return ok(out);
  },
};
