import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Sparkles } from "lucide-react";
import { categoryService, packageService } from "@/services/catalog";
import { PageIntro, PricingTable, FaqList, DraftNotice } from "@/components/public";
import { buttonVariants, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { BRAND, FAQ_ITEMS } from "@/config/site";
import { CATEGORY_ICONS } from "./Home";
import { cn } from "@/lib/utils";
import { captureReferral } from "@/features/referral/attribution";

export function Categories() {
  const q = useQuery({ queryKey: ["categories"], queryFn: () => categoryService.list() });
  return (
    <>
      <PageIntro eyebrow="Kategori acara" title="Satu platform untuk setiap jenis perayaan." lead="Kategori menentukan struktur editor — misalnya profil mempelai untuk pernikahan, atau profil penyelenggara untuk acara bisnis." />
      <div className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <ul className="grid border-t border-charcoal/10 md:grid-cols-2">
          {(q.data ?? []).map((c, i) => {
            const Icon = CATEGORY_ICONS[c.icon] ?? Sparkles;
            return (
              <li key={c.id} className={cn("border-b border-charcoal/10", i % 2 === 0 && "md:border-r")}>
                <Link to={`/categories/${c.slug}`} className="group flex gap-5 p-6 transition-colors hover:bg-white" data-testid={`category-row-${c.slug}`}>
                  <img src={`${c.thumbnail}&w=240`} alt="" loading="lazy" className="h-20 w-20 shrink-0 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-heading text-xl"><Icon className="h-4 w-4 text-olive" />{c.name}</p>
                    <p className="mt-1.5 text-sm text-charcoal/65">{c.description}</p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 opacity-40 transition-opacity group-hover:opacity-100" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

export function Pricing() {
  const q = useQuery({ queryKey: ["packages-public"], queryFn: () => packageService.listPublic() });
  return (
    <>
      <PageIntro eyebrow="Harga" title="Harga jelas, sekali bayar per undangan." lead="Aktif 180 hari sejak pertama kali terbit. Bayar dengan QRIS, biaya layanan Rp0." />
      <div className="mx-auto max-w-7xl px-5 pb-12 sm:px-8"><p className="mb-6">Coba <Link className="underline" to="/templates">template</Link> sebelum bayar. Bagikan ke grup atau per tamu. Tautan bisa dibuka berulang kali tanpa mengurangi kuota QR.</p>{q.data && <PricingTable plans={q.data} />}</div>
      <div className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <h2 className="mb-6 font-heading text-2xl">Perbandingan paket</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[810px] text-sm" data-testid="pricing-compare-table">
            <thead><tr className="border-b border-charcoal/15 text-left"><th className="py-3 font-medium">Fitur</th>{q.data?.map((p) => <th key={p.id} className="py-3 font-medium">{p.name}</th>)}</tr></thead>
            <tbody>
              <tr className="border-b border-charcoal/10"><td className="py-3">QR tamu</td>{q.data?.map(p=><td key={p.id}>{p.qrLimit || "Tidak tersedia"}</td>)}</tr>
              <tr className="border-b border-charcoal/10"><td className="py-3">Masa aktif</td>{q.data?.map((p) => <td key={p.id}>180 hari</td>)}</tr>
              <tr className="border-b border-charcoal/10"><td className="py-3">Jumlah foto</td>{q.data?.map((p) => <td key={p.id}>{p.photoLimit} foto</td>)}</tr>
              {([["customization", "Kustomisasi undangan"], ["rsvp", "RSVP"], ["guestbook", "Buku tamu"], ["maps", "Peta lokasi"], ["music", "Musik latar"], ["video", "Video"], ["gift", "Amplop digital"], ["story", "Kisah perjalanan"],["qr","QR check-in"],["archive","Ryne Memories"]] as const).map(([k, l]) => (
                <tr key={k} className="border-b border-charcoal/10"><td className="py-3">{l}</td>{q.data?.map((p) => <td key={p.id}>{p.entitlements[k] ? "Ya" : "—"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-charcoal/50">Batasan paket bersifat konfigurasi bisnis sementara dan dapat berubah.</p>
      </div>
    </>
  );
}

const FEATURE_GROUPS = [
  ["Personalisasi", ["Nama tamu di sampul undangan", "Warna, tipografi, dan urutan bagian dapat diubah", "Musik latar dengan kontrol putar/jeda", "Galeri foto, video, dan kisah perjalanan"]],
  ["Informasi acara", ["Beberapa jadwal & lokasi dalam satu undangan", "Peta yang dimuat saat dibutuhkan + petunjuk arah", "Hitung mundur menuju hari H", "Dress code dan kontak penyelenggara"]],
  ["Interaksi tamu", ["RSVP dengan jumlah tamu & pilihan acara", "Buku tamu dengan moderasi", "Amplop digital & alamat kirim kado (opsional)", "Tanpa perlu akun untuk tamu"]],
  ["Pengelolaan", ["Daftar tamu dan grup", "Tautan personal + berbagi via WhatsApp", "Ringkasan & ekspor RSVP", "Status publikasi & masa aktif"]],
] as const;

export function Features() {
  return (
    <>
      <PageIntro eyebrow="Fitur" title="Semua yang dibutuhkan tuan rumah, tanpa yang tidak perlu." />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 sm:px-8 md:grid-cols-2">
        {FEATURE_GROUPS.map(([title, items]) => (
          <section key={title} className="border-t border-charcoal/15 pt-6" data-testid={`features-group-${title.toLowerCase().replace(/\s/g, "-")}`}>
            <h2 className="font-heading text-2xl">{title}</h2>
            <ul className="mt-5 space-y-3 text-sm text-charcoal/75">{items.map((i) => <li key={i} className="flex gap-3"><span className="mt-2 h-1 w-3 shrink-0 bg-olive" />{i}</li>)}</ul>
          </section>
        ))}
      </div>
    </>
  );
}

export function HowItWorks() {
  const steps = [
    ["Daftar dengan Google atau email", "Masuk dengan satu klik menggunakan Google, atau gunakan kode OTP yang dikirim ke email Anda."],
    ["Pilih kategori dan template", "Kategori acara menentukan bagian yang tersedia. Template menentukan tampilan awalnya."],
    ["Isi dan kustomisasi", "Editor menyimpan draf secara otomatis. Anda dapat kembali kapan saja untuk melanjutkan."],
    ["Pratinjau di berbagai perangkat", "Pastikan undangan tampil baik di ponsel, tablet, dan desktop sebelum dibagikan."],
    ["Pilih paket dan bayar via QRIS", "Harga akhir dihitung saat checkout, termasuk kode referral atau kupon yang berlaku."],
    ["Publikasikan dan bagikan", "Setelah pembayaran terverifikasi, publikasikan undangan dan kirim tautan personal ke setiap tamu."],
  ];
  return (
    <>
      <PageIntro eyebrow="Cara kerja" title="Enam langkah menuju undangan yang siap dibagikan." />
      <ol className="mx-auto max-w-4xl px-5 pb-20 sm:px-8">
        {steps.map(([t, d], i) => (
          <li key={t} className="grid grid-cols-[3.5rem_1fr] gap-4 border-t border-charcoal/10 py-7">
            <span className="font-heading text-3xl text-olive">{String(i + 1).padStart(2, "0")}</span>
            <div><p className="font-heading text-xl">{t}</p><p className="mt-2 text-sm leading-relaxed text-charcoal/70">{d}</p></div>
          </li>
        ))}
        <Link to="/register" className={cn(buttonVariants({ size: "lg" }), "mt-6 h-12 bg-charcoal px-6 text-ivory")} data-testid="how-cta">Mulai sekarang</Link>
      </ol>
    </>
  );
}

export function ReferAndEarn() {
  const [params] = useSearchParams();
  useEffect(() => { captureReferral(params.get("ref")); }, [params]);
  return (
    <>
      <PageIntro eyebrow="Refer & Earn" title="Bagikan RyneInvite, dapatkan komisi dari setiap pembelian." lead="Program terbuka untuk setiap pelanggan terdaftar — tanpa pendaftaran affiliate terpisah dan tanpa syarat pembelian." />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 sm:px-8 lg:grid-cols-3">
        {[
          ["Dapatkan kode Anda", "Kode dan tautan referral otomatis tersedia di dashboard begitu Anda mendaftar."],
          ["Bagikan ke teman", "Teman Anda dapat memasukkan kode referral saat checkout."],
          ["Cairkan komisi", "Komisi tercatat setelah pembayaran terverifikasi dan dapat dicairkan ke rekening bank Anda."],
        ].map(([t, d], i) => (
          <div key={t} className="border-t-2 border-olive pt-6">
            <p className="font-heading text-4xl text-olive">{i + 1}</p>
            <p className="mt-3 font-heading text-xl">{t}</p>
            <p className="mt-2 text-sm leading-relaxed text-charcoal/70">{d}</p>
          </div>
        ))}
        <div className="lg:col-span-3">
          <p className="max-w-2xl text-sm text-charcoal/60">Besaran komisi, minimum pencairan, dan jadwal pembayaran ditampilkan di dashboard Anda dan dapat berubah sesuai ketentuan program. Kode referral tidak berlaku untuk pembelian akun sendiri.</p>
          <Link to="/register" className={cn(buttonVariants({ size: "lg" }), "mt-6 h-12 bg-charcoal px-6 text-ivory")} data-testid="refer-cta">Daftar dan dapatkan kode</Link>
        </div>
      </div>
    </>
  );
}

export function Faq() {
  return (
    <>
      <PageIntro eyebrow="FAQ" title="Pertanyaan yang sering diajukan" />
      <div className="mx-auto max-w-4xl px-5 pb-20 sm:px-8"><FaqList items={FAQ_ITEMS} /></div>
    </>
  );
}

const HELP_TOPICS = [
  ["Memulai", ["Membuat akun dengan Google", "Masuk dengan kode OTP email", "Membuat undangan pertama"]],
  ["Editor", ["Mengatur jadwal & lokasi", "Menambahkan galeri dan musik", "Menyembunyikan atau mengurutkan bagian"]],
  ["Tamu & RSVP", ["Menambahkan tamu dan grup", "Membagikan tautan personal via WhatsApp", "Mengekspor data RSVP"]],
  ["Pembayaran", ["Membayar dengan QRIS", "Status pembayaran tertunda", "Menggunakan kode referral atau kupon"]],
] as const;

export function Help() {
  const [q, setQ] = useState("");
  const filtered = HELP_TOPICS.map(([t, items]) => [t, items.filter((i) => i.toLowerCase().includes(q.toLowerCase()))] as const).filter(([, i]) => i.length > 0);
  return (
    <>
      <PageIntro eyebrow="Pusat bantuan" title="Bagaimana kami dapat membantu?" />
      <div className="mx-auto max-w-5xl px-5 pb-20 sm:px-8">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari topik bantuan..." className="h-12 bg-white" data-testid="help-search" aria-label="Cari topik bantuan" />
        <div className="mt-10 grid gap-10 sm:grid-cols-2">
          {filtered.map(([t, items]) => (
            <section key={t}>
              <h2 className="font-heading text-xl">{t}</h2>
              <ul className="mt-3 divide-y divide-charcoal/10 border-y border-charcoal/10 text-sm">{items.map((i) => <li key={i} className="py-3">{i}</li>)}</ul>
            </section>
          ))}
          {filtered.length === 0 && <p className="text-sm text-charcoal/60">Topik tidak ditemukan. <Link to="/contact" className="text-olive underline">Hubungi kami</Link>.</p>}
        </div>
      </div>
    </>
  );
}

export function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <>
      <PageIntro eyebrow="Kontak" title="Kirimkan pertanyaan Anda." lead={`Tim kami membalas melalui email ${BRAND.supportEmail} pada hari kerja.`} />
      <div className="mx-auto max-w-2xl px-5 pb-20 sm:px-8">
        {sent ? (
          <p className="border border-success/30 bg-success/10 p-5 text-sm text-success" data-testid="contact-success">Pesan tercatat (mode demonstrasi — tidak ada email yang dikirim).</p>
        ) : (
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); setSent(true); toast.success("Pesan terkirim (demo)"); }} data-testid="contact-form">
            <div><Label htmlFor="c-name">Nama</Label><Input id="c-name" required className="mt-1.5 h-11 bg-white" data-testid="contact-name" /></div>
            <div><Label htmlFor="c-email">Email</Label><Input id="c-email" type="email" required className="mt-1.5 h-11 bg-white" data-testid="contact-email" /></div>
            <div><Label htmlFor="c-msg">Pesan</Label><Textarea id="c-msg" required rows={5} className="mt-1.5 bg-white" data-testid="contact-message" /></div>
            <Button type="submit" size="lg" className="h-11 bg-charcoal text-ivory" data-testid="contact-submit">Kirim pesan</Button>
          </form>
        )}
      </div>
    </>
  );
}

export function About() {
  return (
    <>
      <PageIntro eyebrow="Tentang kami" title="RyneInvite oleh PT RYNEPROJECT CREATIVE LABS." />
      <div className="mx-auto max-w-3xl space-y-5 px-5 pb-20 text-base leading-relaxed text-charcoal/75 sm:px-8">
        <p>RyneInvite adalah produk dari {BRAND.company}, perusahaan teknologi kreatif asal Indonesia. Kami membangun platform undangan digital swalayan yang memadukan desain editorial dengan alat pengelolaan acara yang praktis.</p>
        <p>Kami percaya undangan adalah kesan pertama dari sebuah perayaan. Karena itu setiap template dirancang agar ringan dibuka di jaringan seluler, mudah dibaca, dan tetap personal untuk setiap tamu.</p>
      </div>
    </>
  );
}

function Legal({ title, sections }: { title: string; sections: [string, string][] }) {
  return (
    <>
      <PageIntro eyebrow="Legal" title={title} />
      <article className="mx-auto max-w-3xl px-5 pb-20 sm:px-8">
        <DraftNotice />
        {sections.map(([h, b], i) => (
          <section key={h} className="mb-8">
            <h2 className="font-heading text-xl">{i + 1}. {h}</h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal/75">{b}</p>
          </section>
        ))}
      </article>
    </>
  );
}

export const Terms = () => (
  <Legal title="Syarat dan Ketentuan" sections={[
    ["Penerimaan ketentuan", "Dengan menggunakan RyneInvite, pengguna menyetujui ketentuan ini. [DRAF — menunggu peninjauan hukum]"],
    ["Akun pengguna", "Pengguna bertanggung jawab atas keamanan akun dan seluruh aktivitas di dalamnya."],
    ["Konten undangan", "Pengguna bertanggung jawab atas konten yang diunggah dan wajib memiliki hak atas foto, musik, dan materi lainnya."],
    ["Pembayaran dan masa aktif", "Masa aktif 180 hari dimulai sejak undangan pertama kali diterbitkan."],
    ["Program referral", "Komisi referral tunduk pada ketentuan program yang berlaku dan diverifikasi oleh sistem."],
  ]} />
);
export const Privacy = () => (
  <Legal title="Kebijakan Privasi" sections={[
    ["Data yang dikumpulkan", "Nama, email, data undangan, serta data tamu yang dimasukkan oleh pengguna. [DRAF]"],
    ["Penggunaan data", "Data digunakan untuk menyediakan layanan undangan, RSVP, buku tamu, dan pembayaran."],
    ["Data tamu", "Data RSVP dan ucapan tamu hanya dapat diakses oleh pemilik undangan dan tidak dibagikan kepada pihak ketiga untuk pemasaran."],
    ["Penyimpanan", "Data disimpan pada infrastruktur penyedia cloud dengan kontrol akses yang sesuai."],
    ["Hak pengguna", "Pengguna dapat meminta akses, koreksi, atau penghapusan data melalui tim dukungan."],
  ]} />
);
export const RefundPolicy = () => (
  <Legal title="Kebijakan Refund" sections={[
    ["Ketentuan umum", "Pembayaran yang telah terverifikasi pada prinsipnya tidak dapat dikembalikan. [DRAF]"],
    ["Pengecualian", "Refund dapat dipertimbangkan untuk pembayaran ganda atau kegagalan layanan yang terverifikasi."],
    ["Proses pengajuan", "Pengajuan dilakukan melalui email dukungan dengan menyertakan nomor pesanan."],
  ]} />
);
