// Referral attribution — kept client-side only (sessionStorage) until checkout,
// where the backend validates it. No server write per referral click.
const KEY = "ryneinvite_ref";

export function captureReferral(code: string | null) {
  if (!code) return;
  try { sessionStorage.setItem(KEY, code.trim().toUpperCase().slice(0, 32)); } catch { /* noop */ }
}

export function getAttributedReferral(): string {
  try { return sessionStorage.getItem(KEY) ?? ""; } catch { return ""; }
}
