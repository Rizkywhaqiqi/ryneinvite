import {Savings} from "@/features/shop/Shop"
import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Heart, Gem, Cake, Baby, Sparkles, Briefcase, GraduationCap, MoonStar, ScrollText, Palette, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { categoryService, packageService, templateService } from "@/services/catalog";
import { TemplateCard, PricingTable, FaqList } from "@/components/public";
import { FAQ_ITEMS, HERO_IMAGE } from "@/config/site";
import { cn } from "@/lib/utils";
import { captureReferral } from "@/features/referral/attribution";

export const CATEGORY_ICONS: Record<string, LucideIcon> = { Heart, Gem, Cake, Baby, Sparkles, Briefcase, GraduationCap, MoonStar, ScrollText, Palette };

const STEPS = [
  ["Pilih template", "Telusuri koleksi template sesuai jenis acara dan gaya yang Anda sukai."],
  ["Isi detail acara", "Masukkan nama, jadwal, lokasi, galeri, dan musik melalui editor yang terpandu."],
  ["Pratinjau & bayar", "Lihat hasil di ponsel, tablet, dan desktop, lalu bayar dengan QRIS."],
  ["Bagikan ke tamu", "Kirim tautan personal untuk setiap tamu dan pantau RSVP dari dashboard."],
];

const FEATURES = [
  ["Tautan personal per tamu", "Nama tamu tampil di sampul undangan. Bagikan lewat WhatsApp dalam satu ketukan."],
  ["RSVP & buku tamu", "Tamu mengonfirmasi kehadiran dan menulis ucapan tanpa perlu membuat akun."],
  ["Multi-lokasi & peta", "Akad dan resepsi di tempat berbeda? Tambahkan beberapa jadwal dengan petunjuk arah."],
  ["Amplop digital", "Tampilkan rekening dan alamat kirim kado secara opsional, lengkap dengan tombol salin."],
  ["Musik latar", "Musik diputar saat tamu menekan tombol — menghormati aturan autoplay peramban."],
  ["Ringan di jaringan seluler", "Gambar dimuat bertahap dan peta hanya dimuat saat dibutuhkan."],
];

export default function Home() {
  const [params] = useSearchParams();
  useEffect(() => { captureReferral(params.get("ref")); }, [params]);
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => categoryService.list() });
  const featured = useQuery({ queryKey: ["templates", { featured: true }], queryFn: () => templateService.list({ filters: { featured: "true" }, pageSize: 3 }) });
  const plans = useQuery({ queryKey: ["packages-public"], queryFn: () => packageService.listPublic() });

  return (
    <>
      {/* Hero — asymmetric editorial composition */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-12 pb-16 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:pt-20 lg:pb-24">
          <div className="flex flex-col justify-center">
            <p className="label-caps">Undangan digital · Indonesia</p>
            <h1 data-testid="hero-title" className="mt-5 font-heading text-[2.6rem] leading-[1.05] tracking-tight sm:text-6xl lg:text-[4.2rem]">
              Undangan yang terasa <em className="text-olive">ditulis tangan</em>, dibagikan dalam sekali ketuk.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-charcoal/70 sm:text-lg">
              Rancang undangan pernikahan, lamaran, ulang tahun, hingga acara bisnis. Personalisasi untuk setiap tamu, kelola RSVP, dan terima ucapan — semuanya dari satu tempat.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/register" data-testid="hero-cta-create" className={cn(buttonVariants({ size: "lg" }), "h-12 bg-charcoal px-6 text-ivory hover:bg-charcoal/90")}>
                Buat Undangan <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/templates" data-testid="hero-cta-templates" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 border-charcoal/25 bg-transparent px-6")}>
                Lihat Template
              </Link>
            </div>
            <p className="mt-6 text-xs text-charcoal/50">Draf gratis 14 hari · Bayar saat siap terbit · Tamu tidak perlu mendaftar</p>
          </div>

          {/* Interactive invitation preview */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <img src={`${HERO_IMAGE}&w=900`} alt="Rangkaian undangan pernikahan dengan pita dan segel" className="aspect-[4/5] w-full object-cover" fetchPriority="high" />
            <Link
              to="/preview/botanical-elegance" data-testid="hero-preview-phone"
              className="absolute -bottom-6 -left-4 w-44 border-[6px] border-charcoal bg-[#F4F3EC] shadow-xl transition-transform hover:-translate-y-1 sm:-left-10 sm:w-52"
              style={{ borderRadius: 28 }}
            >
              <div className="overflow-hidden" style={{ borderRadius: 22 }}>
                <img src={`https://images.unsplash.com/photo-1519741497674-611481863552?crop=entropy&cs=srgb&fm=jpg&q=70&w=400`} alt="" className="aspect-[9/12] w-full object-cover" loading="lazy" />
                <div className="px-3 py-4 text-center text-[#2E342D]">
                  <p className="text-[0.55rem] tracking-[0.25em] uppercase opacity-60">Kepada Yth.</p>
                  <p className="font-heading text-base">Bapak Joko Tingkir</p>
                  <span className="mt-2 inline-block bg-olive px-3 py-1 text-[0.6rem] text-white">Buka Undangan</span>
                </div>
              </div>
            </Link>
            <div className="absolute top-6 -right-2 hidden max-w-[12rem] bg-ivory p-4 text-xs shadow-md sm:block">
              <p className="label-caps !text-[0.6rem]">RSVP masuk</p>
              <p className="mt-1.5">Agus &amp; Wulan — <span className="text-success">Hadir, 2 orang</span></p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories — horizontal editorial index */}
      <section className="border-y border-charcoal/10 bg-white" data-testid="home-categories">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-heading text-3xl tracking-tight">Untuk setiap momen</h2>
            <Link to="/categories" className="text-sm text-olive-dark underline-offset-4 hover:underline" data-testid="home-all-categories">Semua kategori</Link>
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-5">
            {(cats.data ?? []).map((c) => {
              const Icon = CATEGORY_ICONS[c.icon] ?? Sparkles;
              return (
                <li key={c.id}>
                  <Link to={`/categories/${c.slug}`} data-testid={`home-category-${c.slug}`} className="group flex items-center gap-3 border-b border-charcoal/10 py-4 text-sm transition-colors hover:text-olive">
                    <Icon className="h-4 w-4 text-olive" />
                    <span className="flex-1">{c.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Featured templates — staggered */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8" data-testid="home-featured">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_2fr]">
          <div>
            <p className="label-caps">Koleksi pilihan</p>
            <h2 className="mt-3 font-heading text-3xl leading-tight tracking-tight sm:text-4xl">Tiga arah desain, satu standar kualitas.</h2>
            <p className="mt-4 text-sm leading-relaxed text-charcoal/70">Botani yang lembut, klasik keraton yang megah, atau editorial modern yang tegas. Setiap template dapat diubah warna, tipografi, dan urutan bagiannya.</p>
            <Link to="/templates" className={cn(buttonVariants({ variant: "outline" }), "mt-6 border-charcoal/25 bg-transparent")} data-testid="home-browse-templates">Jelajahi katalog</Link>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {(featured.data?.items ?? []).map((t, i) => (
              <div key={t.id} className={cn(i === 1 && "sm:mt-12")}><TemplateCard t={t} tall /></div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works — numbered editorial list */}
      <section className="bg-charcoal text-ivory" data-testid="home-how">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <p className="label-caps !text-sand">Cara kerja</p>
          <h2 className="mt-3 max-w-xl font-heading text-3xl tracking-tight sm:text-4xl">Dari ide sampai tersebar, dalam satu sore.</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="border-t border-ivory/20 pt-5">
                <span className="font-heading text-4xl text-sand">0{i + 1}</span>
                <p className="mt-4 font-medium">{t}</p>
                <p className="mt-2 text-sm leading-relaxed text-ivory/65">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features — two column prose list */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8" data-testid="home-features">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="label-caps">Fitur</p>
            <h2 className="mt-3 font-heading text-3xl tracking-tight sm:text-4xl">Dirancang untuk tuan rumah, nyaman untuk tamu.</h2>
            <Link to="/features" className="mt-6 inline-flex items-center gap-1 text-sm text-olive-dark underline-offset-4 hover:underline" data-testid="home-all-features">Semua fitur <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
          <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            {FEATURES.map(([t, d]) => (
              <div key={t}>
                <dt className="font-heading text-xl">{t}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-charcoal/70">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Pricing overview */}
      <Savings/><section className="border-t border-charcoal/10 bg-sand-light" data-testid="home-pricing">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="label-caps">Harga</p>
              <h2 className="mt-3 font-heading text-3xl tracking-tight sm:text-4xl">Sekali bayar, tanpa langganan.</h2>
            </div>
            <Link to="/pricing" className="text-sm text-olive-dark underline-offset-4 hover:underline" data-testid="home-pricing-detail">Bandingkan paket</Link>
          </div>
          {plans.data && <PricingTable plans={plans.data} />}
        </div>
      </section>

      {/* Refer & Earn intro */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2" data-testid="home-referral">
        <img src="https://images.unsplash.com/photo-1606216794074-735e91aa2c92?crop=entropy&cs=srgb&fm=jpg&q=75&w=900" alt="Pasangan berbagi kebahagiaan" loading="lazy" className="aspect-[5/4] w-full object-cover" />
        <div className="flex flex-col justify-center">
          <p className="label-caps">Refer &amp; Earn</p>
          <h2 className="mt-3 font-heading text-3xl tracking-tight sm:text-4xl">Rekomendasikan, lalu dapatkan komisi.</h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-charcoal/70">Setiap pelanggan otomatis memiliki kode referral — tanpa pendaftaran affiliate terpisah dan tanpa harus membeli lebih dulu. Teman Anda mendapat harga khusus, Anda mendapat komisi yang dapat dicairkan ke rekening bank.</p>
          <Link to="/refer-and-earn" className={cn(buttonVariants({ variant: "outline" }), "mt-6 w-fit border-charcoal/25 bg-transparent")} data-testid="home-referral-cta">Pelajari program</Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-5 pb-20 sm:px-8" data-testid="home-faq">
        <h2 className="mb-8 font-heading text-3xl tracking-tight">Pertanyaan umum</h2>
        <FaqList items={FAQ_ITEMS.slice(0, 5)} />
        <Link to="/faq" className="mt-6 inline-block text-sm text-olive-dark underline-offset-4 hover:underline" data-testid="home-faq-all">Lihat semua pertanyaan</Link>
      </section>

      {/* Final CTA */}
      <section className="bg-olive text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-5 py-16 sm:px-8 md:flex-row md:items-center md:justify-between">
          <h2 className="max-w-xl font-heading text-3xl leading-tight sm:text-4xl">Hari istimewa Anda layak diumumkan dengan indah.</h2>
          <Link to="/register" data-testid="final-cta-create" className={cn(buttonVariants({ size: "lg" }), "h-12 bg-ivory px-6 text-charcoal hover:bg-white")}>Mulai buat undangan</Link>
        </div>
      </section>
    </>
  );
}
