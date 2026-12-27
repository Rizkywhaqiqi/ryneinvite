// Settings service: feature flags (demo-persisted) + website content blocks.
import type { FeatureFlag } from "@/types";
import { db, persist } from "./mock/store";
import { ok } from "./api/base";

export const settingsService = {
  flags(): Promise<FeatureFlag[]> {
    return ok(db.featureFlags);
  },
  setFlag(key: string, enabled: boolean): Promise<FeatureFlag> {
    const f = db.featureFlags.find((x) => x.key === key);
    if (!f) throw new Error("Flag tidak ditemukan");
    f.enabled = enabled;
    persist();
    return ok(f);
  },
  isEnabled(key: string): boolean {
    return db.featureFlags.find((f) => f.key === key)?.enabled ?? false;
  },
};
