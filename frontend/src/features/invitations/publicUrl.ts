import type { Invitation } from "@/types";
export const publicUrl = (inv: Invitation) =>
  location.origin + "/u/" + encodeURIComponent(inv.slug);
