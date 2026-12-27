import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { db } from "@/services/mock/store";
import { formatIDR as rp } from "@/lib/format";
import { keys, extras, offer, cost, read, write, included } from "./rules";
import { PACKAGES } from "@/config/site";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
const field = "block w-full rounded border bg-background px-3 py-2";
export function AdminShop() {
  const qc = useQueryClient();
  const [id, select] = useState(db.templates[0].id);
  const t = db.templates.find((x) => x.id === id)!;
  const [o, set] = useState(offer(t));
  const [scenario, update] = useState(() =>
    read("scenario", {
      fixed: 500000,
      count: 50,
      service: 12000,
      fees: 2,
      commission: 10,
      discount: 5,
    }),
  );
  const [prices, edit] = useState(() => keys.map(cost));
  const { fixed, count, service, fees, commission, discount } = scenario;
  const paid = db.orders.filter((x) => x.status === "paid");
  const sales = db.templates
    .map((x) => ({
      name: x.name,
      total: paid
        .filter((y) => y.templateId === x.id && !y.addonOnly)
        .reduce((n, y) => n + y.total, 0),
    }))
    .sort((a, b) => b.total - a.total);
  const tasks = db.invitations.filter((i) => i.paid && included(i, "help"));
  return (
    <section className="mt-6 grid gap-5 rounded-xl border bg-card p-5 text-sm">
      <h2 className="font-heading text-xl">Penjualan per desain</h2>
      <form
        className="grid gap-4 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (o.promo && (o.promo < 29000 || o.promo >= o.price)) {
            toast.error("Promo minimal Rp29.000 dan di bawah harga normal.");
            return;
          }
          write("offer:" + id, o);
          keys.forEach((k, j) => write("extra:" + k, prices[j]));
          void qc.invalidateQueries();
          toast.success("Harga demo disimpan");
        }}
      >
        <label>
          Template
          <select
            className={field}
            value={id}
            onChange={(e) => {
              select(e.target.value);
              set(offer(db.templates.find((x) => x.id === e.target.value)!));
            }}
          >
            {db.templates.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Metode
          <select
            className={field}
            value={o.mode}
            onChange={(e) => set({ ...o, mode: e.target.value })}
          >
            <option value="both">Keduanya</option>
            <option value="single">Satuan</option>
            <option value="package">Paket</option>
          </select>
        </label>
        {(
          [
            ["price", "Harga satuan", 29000, 500000],
            ["referral", "Diskon referral (%)", 0, 20],
            ["promo", "Harga promo (0 = nonaktif)", 0, 500000],
            ["photos", "Jumlah foto", 1, 50],
            ["months", "Bulan aktif", 1, 12],
          ] as const
        ).map(([k, l, min, max]) => (
          <label key={k}>
            {l}
            <input
              required
              className={field}
              type="number"
              min={min}
              max={max}
              value={o[k]}
              onChange={(e) => set({ ...o, [k]: +e.target.value })}
            />
          </label>
        ))}
        {keys.map((k, j) => (
          <label key={k}>
            {extras[k][0]}
            <input
              required
              className={field}
              type="number"
              min={5000}
              max={500000}
              value={prices[j]}
              onChange={(e) =>
                edit(prices.map((v, i) => (i === j ? +e.target.value : v)))
              }
            />
          </label>
        ))}
        <Button type="submit">Simpan harga</Button>
      </form>
      <h2 className="font-heading text-xl">Simulasi margin per transaksi</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(scenario) as (keyof typeof scenario)[]).map((k, j) => (
          <label key={k}>
            {
              [
                "Biaya tetap per bulan",
                "Transaksi per bulan",
                "Biaya variabel per acara",
                "Biaya transaksi (%)",
                "Komisi (%)",
                "Diskon (%)",
              ][j]
            }
            <input
              className={field}
              type="number"
              value={scenario[k]}
              onChange={(e) => {
                const s = {
                  ...scenario,
                  [k]: Math.min(
                    j > 2 ? 100 : 1e10,
                    Math.max(k === "count" ? 1 : 0, +e.target.value),
                  ),
                };
                update(s);
                write("scenario", s);
              }}
            />
          </label>
        ))}
      </div>
      {[{ name: t.name, price: o.promo || o.price }, ...PACKAGES].map((p) => {
        const margin =
          p.price * (1 - discount / 100) * (1 - (fees + commission) / 100) -
          service -
          fixed / count -
          (p.name === "Exclusive" ? 35000 : 0);
        return (
          <p key={p.name} className="flex justify-between border-b pb-2">
            {p.name}
            <strong className={margin <= 0 ? "text-destructive" : "text-olive"}>
              {rp(Math.round(margin))}
            </strong>
          </p>
        );
      })}
      <p>
        Simulasi sebelum pajak. Asumsi biaya tambahan layanan Exclusive
        Rp35.000. Angka ini tidak mengubah tarif pelanggan.
      </p>
      <p>
        Data demo lokal ·{" "}
        {new Blob([JSON.stringify(db)]).size.toLocaleString("id-ID")} byte
        termasuk metadata, tanpa aset eksternal.
      </p>
      <details>
        <summary>Pendapatan desain dari pesanan baru</summary>
        {sales.map((x) => (
          <p key={x.name}>
            {x.name} · {rp(x.total)}
          </p>
        ))}
      </details>
      <details>
        <summary>Terima beres · {tasks.length} acara</summary>
        {tasks.map((i) => (
          <label className="block" key={i.id}>
            <input
              type="checkbox"
              defaultChecked={read("done:" + i.id, false)}
              onChange={(e) => write("done:" + i.id, e.target.checked)}
            />{" "}
            Selesai · {i.title} · {i.ownerName}
          </label>
        ))}
      </details>
    </section>
  );
}
