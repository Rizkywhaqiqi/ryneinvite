// Demo only. Store anonymous counters without account data or URL parameters.
export const labels = {
  home: "Beranda",
  catalog: "Katalog",
  preview: "Pratinjau",
  try: "Personalisasi",
  draft: "Draf baru",
  order: "Pesanan baru",
  paid: "Pembelian lunas",
  published: "Terbit pertama",
};
type Step = keyof typeof labels;
export function count(step: Step) {
  try {
    return Number(localStorage.getItem("ryne:count:" + step)) || 0;
  } catch {
    return 0;
  }
}
export function record(step: Step) {
  try {
    localStorage.setItem("ryne:count:" + step, String(count(step) + 1));
  } catch {
    /* Optional analytics must never block orders. */
  }
}
