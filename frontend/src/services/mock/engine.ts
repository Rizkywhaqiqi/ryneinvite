// Tiny query engine over the mock store: search, filter, sort, paginate.
// Mirrors the pagination contract of the future REST API (docs/API_CONTRACT.md).
import type { ListQuery, Paginated } from "@/types";

const get = (it: object, k: string): unknown => (it as Record<string, unknown>)[k];

export function processList<T extends object>(
  items: T[],
  q: ListQuery = {},
  searchFields: string[] = [],
): Paginated<T> {
  let out = [...items];

  if (q.search) {
    const s = q.search.toLowerCase();
    out = out.filter((it) => searchFields.some((f) => String(get(it, f) ?? "").toLowerCase().includes(s)));
  }
  if (q.filters) {
    for (const [k, v] of Object.entries(q.filters)) {
      if (v && v !== "all" && !["style", "color", "tier", "featured", "new"].includes(k)) {
        out = out.filter((it) => String(get(it, k) ?? "") === v);
      }
    }
  }
  if (q.sort && !["newest", "oldest"].includes(q.sort)) {
    const dir = q.dir === "asc" ? 1 : -1;
    const key = q.sort;
    out.sort((a, b) => {
      const av = get(a, key);
      const bv = get(b, key);
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
    });
  }

  const page = Math.max(1, q.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, q.pageSize ?? 20));
  const total = out.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return { items: out.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total, totalPages };
}
