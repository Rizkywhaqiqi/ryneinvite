import { db } from "@/services/mock/store";
import { PACKAGES } from "@/config/site";
import { formatIDR } from "@/lib/format";
import { estimate } from "./rules";

export function AdminShop() {
  const sales = db.templates
    .map((t) => ({
      name: t.name,
      id: t.id,
      amount: db.orders
        .filter(
          (o) => o.status === "paid" && !o.addonOnly && o.templateId === t.id,
        )
        .reduce((total, o) => total + o.total, 0),
    }))
    .sort((a, b) => b.amount - a.amount);
  return (
    <section className="mt-8 space-y-4 border-t pt-6">
      <h2 className="font-heading text-2xl">Profit Guard</h2>
      <p className="text-sm">
        Simulasi sebelum pajak dengan voucher maksimum dan komisi referral.
        Biaya mencakup gateway dan alokasi operasional. Gunakan estimasi ini
        untuk menguji harga, tagihan aktual belum terhubung.
      </p>
      {PACKAGES.map((p) => {
        const paid = p.price - Math.floor((p.price * p.voucherCap) / 100);
        const r = estimate(paid, p.hpp, p.commission);
        return (
          <div
            key={p.code}
            className="grid gap-2 border-b pb-4 text-sm sm:grid-cols-3"
          >
            <strong>
              {p.name} · v{p.revision}
            </strong>
            <span>
              Bayar {formatIDR(paid)} · Komisi {formatIDR(r.fee)}
            </span>
            <span>
              Sisa {formatIDR(r.profit)} · {(r.margin * 100).toFixed(1)}%
            </span>
          </div>
        );
      })}
      <details>
        <summary className="cursor-pointer font-heading text-xl">
          Penjualan per desain
        </summary>
        <p className="my-3 text-sm">
          Pesanan paket lunas yang memiliki referensi desain. Tambahan kuota dan
          upgrade dihitung terpisah.
        </p>
        {sales.map((t) => (
          <div className="flex justify-between border-t py-2" key={t.id}>
            <span>{t.name}</span>
            {formatIDR(t.amount)}
          </div>
        ))}
      </details>
    </section>
  );
}
