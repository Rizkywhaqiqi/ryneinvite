import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import type { Template } from "@/types";
import { PACKAGES } from "@/config/site";
import { formatIDR as rp } from "@/lib/format";
import { offer, read, write, singlePrice } from "./rules";
export function Favorite({ t }: { t: Template }) {
  const [fav, set] = useState(() => read<string[]>("fav", []).includes(t.id));
  const qc = useQueryClient();
  return (
    <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2 text-sm">
      <span>
        {offer(t).mode === "package" ? (
          "Hanya paket"
        ) : (
          <>
            Satuan · {offer(t).promo > 0 && <s>{rp(offer(t).price)}</s>}{" "}
            {rp(singlePrice(t))}
          </>
        )}
      </span>
      <button
        className="p-2"
        aria-label={"Favorit " + t.name}
        aria-pressed={fav}
        onClick={() => {
          const rest = read<string[]>("fav", []).filter((x) => x !== t.id);
          write("fav", fav ? rest : [...rest, t.id]);
          set(!fav);
          void qc.invalidateQueries({ queryKey: ["templates"] });
        }}
      >
        <Heart size={18} fill={fav ? "currentColor" : "none"} />
      </button>
    </div>
  );
}
export function Savings() {
  const [qty, set] = useState(250),
    [unit, price] = useState(3000),
    [code, pick] = useState("basic");
  const plans = PACKAGES.filter((x) => x.status === "active");
  const p = plans.find((x) => x.code === code) ?? plans[0];
  if (!p) return null;
  const diff = unit * qty - p.price;
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-2">
      <div>
        <p className="label-caps">Anggaran acara</p>
        <h2 className="mt-4 font-heading text-4xl">Hitung biaya undanganmu</h2>
        <p className="my-5 max-w-md">
          Pilih satu desain atau paket yang bisa berganti tema. Bayar sekali
          untuk satu acara. Isi sendiri atau pesan layanan terima beres.
        </p>
        <Link className="underline underline-offset-4" to="/templates">
          Lihat harga satuan
        </Link>
      </div>
      <div className="grid gap-5 bg-charcoal p-6 text-ivory sm:p-9">
        <label>
          Jumlah cetak · {qty} lembar
          <input
            className="block w-full accent-sand"
            type="range"
            min="25"
            max="2000"
            step="25"
            value={qty}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <label>
          Harga per lembar · {rp(unit)}
          <input
            className="block w-full accent-sand"
            type="range"
            min="500"
            max="10000"
            step="500"
            value={unit}
            onChange={(e) => price(+e.target.value)}
          />
        </label>
        <select
          aria-label="Bandingkan paket"
          className="bg-ivory p-3 text-charcoal"
          value={p.code}
          onChange={(e) => pick(e.target.value)}
        >
          {plans.map((x) => (
            <option key={x.code} value={x.code}>
              {x.name} · {rp(x.price)}
            </option>
          ))}
        </select>
        <p aria-live="polite" className="font-heading text-2xl">
          {diff >= 0 ? "Hemat " : "Lebih mahal "}
          {rp(Math.abs(diff))}
        </p>
        <small>
          Estimasi dibanding cetak {rp(qty * unit)}, tanpa biaya kirim dan
          tambahan. Paket Premium dan Exclusive termasuk arsip Ryne Memories.
        </small>
      </div>
    </section>
  );
}
