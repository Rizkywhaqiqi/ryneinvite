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
// Only built-in demo designs migrate. Customer snapshots, Studio series and
// admin-created templates (tpl-0001, etc.) retain their original IDs and status.
const collection = illustratedTemplates();
if (!db.meta.signatureCollection) {
  for (const old of db.templates) {
    if (old.series || !/^(ryne-|tpl-[a-z])/.test(old.id)) continue;
    const next = collection.find(t => t.id === old.id && t.manifest?.edition);
    if (next && !old.manifest?.edition && old.version === "1.0.0")
      Object.assign(old, next, { status: old.status, createdAt: old.createdAt });
    if (!next && old.status === "published") old.status = "archived";
  }
  db.meta.signatureCollection = 1;
}
db.templates.unshift(
  ...collection.filter(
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
