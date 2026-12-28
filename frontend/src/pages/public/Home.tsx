import Showcase from "./Showcase";
import { record } from "@/features/sales/metrics";
import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Calendar,
  Heart,
  Gem,
  Cake,
  Baby,
  Sparkles,
  Briefcase,
  GraduationCap,
  MoonStar,
  ScrollText,
  Palette,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { packageService, templateService } from "@/services/catalog";
import { TemplateCard, PricingTable, FaqList } from "@/components/public";
import { FAQ_ITEMS } from "@/config/site";
import { cn } from "@/lib/utils";
import { captureReferral } from "@/features/referral/attribution";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Calendar,
  Heart,
  Gem,
  Cake,
  Baby,
  Sparkles,
  Briefcase,
  GraduationCap,
  MoonStar,
  ScrollText,
  Palette,
};

const STEPS = [
  [
    "Pilih template",
    "Pilih jenis acara, buka demo dan coba nama Anda tanpa masuk.",
  ],
  [
    "Isi detail acara",
    "Masuk untuk menyimpan draf. Lengkapi jadwal, lokasi dan galeri di editor.",
  ],
  [
    "Pratinjau & bayar",
    "Lihat hasil di ponsel, tablet, dan desktop, lalu bayar dengan QRIS.",
  ],
  [
    "Bagikan ke tamu",
    "Terbitkan undangan. Kirim tautan personal atau bagikan ke grup, lalu pantau konfirmasi tamu.",
  ],
];

const FEATURES = [
  [
    "Tautan personal per tamu",
    "Nama tamu tampil di sampul undangan. Bagikan lewat WhatsApp dalam satu ketukan.",
  ],
  [
    "RSVP & buku tamu",
    "Tamu mengonfirmasi kehadiran dan menulis ucapan tanpa perlu membuat akun.",
  ],
  [
    "Multi-lokasi & peta",
    "Akad dan resepsi di tempat berbeda? Tambahkan beberapa jadwal dengan petunjuk arah.",
  ],
  [
    "Amplop digital",
    "Mulai paket Alive, Anda bisa mencantumkan rekening atau alamat untuk pengiriman kado.",
  ],
  [
    "Musik latar",
    "Musik diputar saat tamu menekan tombol — menghormati aturan autoplay peramban.",
  ],
  [
    "Ryne Memories",
    "Unduh ringkasan acara, foto yang tersedia dan rekap tamu dalam satu arsip ZIP setelah pembayaran.",
  ],
];

export default function Home() {
  const [params] = useSearchParams();
  useEffect(() => {
    captureReferral(params.get("ref"));
  }, [params]);
  useEffect(() => record("home"), []);
  const catalog = useQuery({
    queryKey: ["templates", "published"],
    queryFn: templateService.published,
  });
  const items = catalog.data ?? [];
  const featured = items.filter((t) => t.featured).slice(0, 3);
  const plans = useQuery({
    queryKey: ["packages-public"],
    queryFn: () => packageService.listPublic(),
  });

  return (
    <>
      <Showcase templates={items} plans={plans.data ?? []} />
      {/* Featured templates — staggered */}
      <section
        className="mx-auto max-w-7xl px-5 py-20 sm:px-8"
        data-testid="home-featured"
      >
        <div className="grid gap-10 lg:grid-cols-[0.8fr_2fr]">
          <div>
            <p className="label-caps">Koleksi pilihan</p>
            <h2 className="mt-3 font-heading text-3xl leading-tight tracking-tight sm:text-4xl">
              Pilih suasana acara Anda.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-charcoal/70">
              Pilih undangan yang bisa dibaca, ditonton, atau dimainkan. Coba nama,
              tanggal, dan foto Anda tanpa harus masuk.
            </p>
            <Link
              to="/templates"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "mt-6 border-charcoal/25 bg-transparent",
              )}
              data-testid="home-browse-templates"
            >
              Jelajahi katalog
            </Link>
            <Link
              to="/categories"
              data-testid="home-all-categories"
              className="mt-4 block text-sm underline"
            >
              Semua jenis acara
            </Link>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {featured.map((t, i) => (
              <div key={t.id} className={cn(i === 1 && "sm:mt-12")}>
                <TemplateCard t={t} tall />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works — numbered editorial list */}
      <section className="bg-charcoal text-ivory" data-testid="home-how">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <p className="label-caps !text-sand">Cara kerja</p>
          <h2 className="mt-3 max-w-xl font-heading text-3xl tracking-tight sm:text-4xl">
            Dari memilih desain hingga mengundang tamu.
          </h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="border-t border-ivory/20 pt-5">
                <span className="font-heading text-4xl text-sand">
                  0{i + 1}
                </span>
                <p className="mt-4 font-medium">{t}</p>
                <p className="mt-2 text-sm leading-relaxed text-ivory/65">
                  {d}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features — two column prose list */}
      <section
        className="mx-auto max-w-7xl px-5 py-20 sm:px-8"
        data-testid="home-features"
      >
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="label-caps">Fitur</p>
            <h2 className="mt-3 font-heading text-3xl tracking-tight sm:text-4xl">
              Dirancang untuk tuan rumah, nyaman untuk tamu.
            </h2>
            <Link
              to="/features"
              className="mt-6 inline-flex items-center gap-1 text-sm text-olive-dark underline-offset-4 hover:underline"
              data-testid="home-all-features"
            >
              Semua fitur <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            {FEATURES.map(([t, d]) => (
              <div key={t}>
                <dt className="font-heading text-xl">{t}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-charcoal/70">
                  {d}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Pricing overview */}
      <section
        className="border-t border-charcoal/10 bg-sand-light"
        data-testid="home-pricing"
      >
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="label-caps">Harga</p>
              <h2 className="mt-3 font-heading text-3xl tracking-tight sm:text-4xl">
                Sekali bayar, tanpa langganan.
              </h2>
            </div>
            <Link
              to="/pricing"
              className="text-sm text-olive-dark underline-offset-4 hover:underline"
              data-testid="home-pricing-detail"
            >
              Bandingkan paket
            </Link>
          </div>
          {plans.data && <PricingTable plans={plans.data} templates={items} />}
        </div>
      </section>

      {/* FAQ */}
      <section
        className="mx-auto max-w-4xl px-5 py-20 sm:px-8"
        data-testid="home-faq"
      >
        <h2 className="mb-8 font-heading text-3xl tracking-tight">
          Pertanyaan umum
        </h2>
        <FaqList items={FAQ_ITEMS.slice(0, 5)} />
        <Link
          to="/faq"
          className="mt-6 inline-block text-sm text-olive-dark underline-offset-4 hover:underline"
          data-testid="home-faq-all"
        >
          Lihat semua pertanyaan
        </Link>
      </section>

      {/* Final CTA */}
      <section className="bg-olive text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-5 py-16 sm:px-8 md:flex-row md:items-center md:justify-between">
          <h2 className="max-w-xl font-heading text-3xl leading-tight sm:text-4xl">
            Hari istimewa Anda layak diumumkan dengan indah.
          </h2>
          <Link
            to="/templates"
            data-testid="final-cta-create"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-12 bg-ivory px-6 text-charcoal hover:bg-white",
            )}
          >
            Pilih desain undangan
          </Link>
        </div>
      </section>
    </>
  );
}
