// In-memory demo store with localStorage persistence (browser persistence only for
// non-sensitive demonstration data — no credentials, tokens, or real personal data).
import { buildSeed, type StoreData } from "./fixtures";

const KEY = "ryneinvite_demo_store_v3";

let data: StoreData;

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

export function persist(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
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
