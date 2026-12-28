import { illustratedTemplates } from "./collection";
// In-memory demo store with localStorage persistence (browser persistence only for
// non-sensitive demonstration data — no credentials, tokens, or real personal data).
import { buildSeed, type StoreData } from "./fixtures";

const KEY = "ryneinvite_demo_store_v4";

function load(): StoreData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreData;
      if (parsed && parsed.meta && Array.isArray(parsed.users)) return parsed;
    }
  } catch {
    // corrupt or unavailable storage — fall through to seed
  }
  return buildSeed();
}

export const db: StoreData = load();
// Upgrade saved demos without replacing Studio revisions or reactivating hidden designs.
db.templates.unshift(
  ...illustratedTemplates().filter(
    (t) => !db.templates.some((x) => x.id === t.id || x.slug === t.slug),
  ),
);

export function persist(strict = false): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    if (strict)
      throw Error("Penyimpanan penuh. Muat ulang dan kurangi ukuran aset.");
    // storage full/unavailable — demo continues in-memory
  }
}

export function resetStore(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
  location.href = "/";
}

export function nextId(prefix: string): string {
  const n = db.meta.nextId++;
  persist();
  return `${prefix}-${String(n).padStart(4, "0")}`;
}

// Repair stale package selections in older browser demos. A pending upgrade,
// an add-on or another customer's order must never grant a higher tier.
const purchases = new Map<string, StoreData["orders"][number]>();
for (const order of db.orders) {
  if (order.status !== "paid" || order.addonOnly) continue;
  const key = JSON.stringify([order.invitationId, order.userId]);
  const previous = purchases.get(key);
  if (
    !previous ||
    Date.parse(order.createdAt) >= Date.parse(previous.createdAt)
  )
    purchases.set(key, order);
}
for (const inv of db.invitations) {
  if (!inv.paid) continue;
  const last = purchases.get(JSON.stringify([inv.id, inv.ownerId]));
  const code = last?.packageCode ?? inv.terms?.code ?? inv.packageCode;
  inv.packageCode = code;
  if (inv.terms?.code !== code)
    inv.terms =
      last?.terms?.code === code ? structuredClone(last.terms) : undefined;
}
