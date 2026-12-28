import {Savings} from "@/features/shop/Shop";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Sparkles } from "lucide-react";
import { categoryService, templateService, packageService } from "@/services/catalog";
import { PageIntro, PricingTable, FaqList, DraftNotice } from "@/components/public";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { Input } from "@/components/ui/input";
import { BRAND, FAQ_ITEMS } from "@/config/site";
import { CATEGORY_ICONS } from "@/config/categoryIcons";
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
  const templates=useQuery({queryKey:["templates","published"],queryFn:templateService.published});
  const q = useQuery({ queryKey: ["packages-public"], queryFn: () => packageService.listPublic() });
  return (
    <>
      <PageIntro eyebrow="Harga" title="Harga jelas, sekali bayar per undangan." lead="Aktif 180 hari sejak pertama kali terbit. Bayar dengan QRIS, biaya layanan Rp0." />
      <div className="mx-auto max-w-7xl px-5 pb-12 sm:px-8"><p className="mb-6">Coba <Link className="underline" to="/templates">template</Link> sebelum bayar. Bagikan ke grup atau per tamu. Tautan bisa dibuka berulang kali tanpa mengurangi kuota QR.</p>{q.data && <PricingTable plans={q.data} templates={templates.data} />}</div>
      <div className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <h2 className="mb-6 font-heading text-2xl">Perbandingan paket</h2>
        <p className="mb-6 max-w-2xl leading-relaxed">Semua paket bisa menerima konfirmasi kehadiran (RSVP). Untuk mencatat kedatangan dengan memindai QR, pilih Story atau lebih tinggi. Satu QR bisa untuk satu keluarga.</p>
        <details className="mb-6 rounded-xl bg-[#edf1e7] p-4"><summary className="cursor-pointer font-medium">Suka desain sederhana tapi butuh lebih banyak QR?</summary><p className="mt-2">Pilih paket sesuai jumlah QR. Anda bebas memakai desain dari paket di bawahnya. Misalnya, pilih Beyond dan gunakan desain Alive. Kuota tetap mengikuti Beyond.</p></details>
        <div className="mb-6 grid gap-2 text-sm lg:hidden">
          <div className="grid grid-cols-[1.5fr_1fr_1fr] font-semibold"><span>Paket</span><span>Foto</span><span>QR tamu</span></div>
          {q.data?.map(plan=><div key={plan.id} className="grid grid-cols-[1.5fr_1fr_1fr] border-t py-3"><span>{plan.name.slice(5)}</span><span>{plan.photoLimit}</span><span>{plan.qrLimit||"Tanpa QR"}</span></div>)}
          <p>Semua paket mencakup RSVP, buku tamu, peta, musik dan arsip Ryne Memories. Mulai Alive, tambahkan cerita, amplop digital, video dan lagu sendiri. QR check-in tersedia mulai Story.</p>
        </div>
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[810px] text-sm" data-testid="pricing-compare-table">
            <thead><tr className="border-b border-charcoal/15 text-left"><th className="py-3 font-medium">Fitur</th>{q.data?.map((p) => <th key={p.id} className="py-3 font-medium">{p.name}</th>)}</tr></thead>
            <tbody>
              <tr className="border-b border-charcoal/10"><td className="py-3">Unggah lagu sendiri</td>{q.data?.map(p=><td key={p.id}>{p.code==="essential"?"—":"Ya"}</td>)}</tr>
              <tr className="border-b border-charcoal/10"><td className="py-3">QR tamu</td>{q.data?.map(p=><td key={p.id}>{p.qrLimit || "Tidak tersedia"}</td>)}</tr>
              <tr className="border-b border-charcoal/10"><td className="py-3">Masa aktif</td>{q.data?.map((p) => <td key={p.id}>180 hari</td>)}</tr>
              <tr className="border-b border-charcoal/10"><td className="py-3">Jumlah foto</td>{q.data?.map((p) => <td key={p.id}>{p.photoLimit} foto</td>)}</tr>
              {([["customization", "Kustomisasi undangan"], ["rsvp", "RSVP"], ["guestbook", "Buku tamu"], ["maps", "Peta lokasi"], ["music", "Musik latar"], ["video", "Video"], ["gift", "Amplop digital"], ["story", "Kisah perjalanan"],["qr","QR check-in"],["archive","Ryne Memories"]] as const).map(([k, l]) => (
                <tr key={k} className="border-b border-charcoal/10"><td className="py-3">{l}</td>{q.data?.map((p) => <td key={p.id}>{p.entitlements[k] ? "Ya" : "—"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-charcoal/50">Satu QR untuk satu undangan tamu, termasuk keluarga. Jumlah orang yang datang dicatat terpisah. Kuota di atas mengikuti pengaturan demo.</p>
        <details className="mt-6 border-y border-charcoal/15 py-5">
          <summary className="cursor-pointer font-medium">Bandingkan biaya dengan undangan cetak</summary>
          <Savings/>
        </details>
      </div>
    </>
  );
}

const FEATURE_GROUPS = [
  ["Personalisasi", ["Nama tamu di sampul undangan", "Warna, tipografi, dan urutan bagian dapat diubah", "Musik latar dengan kontrol putar/jeda", "Galeri foto di semua paket, video dan kisah perjalanan mulai Alive"]],
  ["Informasi acara", ["Beberapa jadwal & lokasi dalam satu undangan", "Peta yang dimuat saat dibutuhkan + petunjuk arah", "Hitung mundur menuju hari H", "Dress code dan kontak penyelenggara"]],
  ["Interaksi tamu", ["RSVP dengan jumlah tamu & pilihan acara", "Buku tamu dengan moderasi", "Amplop digital dan alamat kirim kado mulai Alive", "Tanpa perlu akun untuk tamu"]],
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
    
    ["Pilih kategori dan template", "Kategori acara menentukan bagian yang tersedia. Template menentukan tampilan awalnya."],
    ["Coba sebelum masuk","Buka pratinjau, lalu coba nama, tanggal, dan foto. Masuk untuk menyimpan draf."],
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
        <Link to="/templates" className={cn(buttonVariants({ size: "lg" }), "mt-6 h-12 bg-charcoal px-6 text-ivory")} data-testid="how-cta">Mulai sekarang</Link>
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
          ["Cairkan komisi", "Lihat pencatatan komisi setelah pembayaran terverifikasi. Pencairan di versi demo hanya simulasi."],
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
  ["Memulai", [
    ["Bagaimana cara mencoba desain?", "Buka katalog, pilih jenis acara lalu tekan Pratinjau. Nama dan tanggal bisa dicoba tanpa login. Masuk untuk menyimpan draf."],
    ["Bagaimana cara masuk?", "Pilih Google atau email. Gunakan data fiktif dan kode OTP yang tercantum di layar selama demo."],
    ["Kapan masa aktif dimulai?", "Draf dan undangan yang telah dibayar tetapi belum terbit belum memakai masa aktif. Masa 180 hari dihitung sejak pertama terbit."],
  ]],
  ["Editor",[
    ["Bagaimana mengatur jadwal dan lokasi?", "Di editor, buka bagian jadwal. Isi tanggal, jam, nama tempat, alamat dan tautan peta. Tambahkan jadwal terpisah untuk lokasi lain."],
    ["Bagaimana menambahkan foto?", "Di galeri, pilih foto hingga 10 MB per berkas. Jika penyimpanan browser penuh, kurangi ukuran gambar. Batas jumlah foto mengikuti paket."],
    ["Bagaimana menyimpan arsip?", "Setelah lunas, buka Ringkasan undangan lalu pilih Unduh Ryne Memories. ZIP berisi ringkasan offline dan rekap. Simpan di tempat pribadi karena ada data tamu."],
  ]],
  ["Tamu dan RSVP",[
    ["Bisakah saya mengirim lewat WhatsApp?", "Setelah terbit, salin tautan umum dari Ringkasan untuk grup. Untuk nama personal, gunakan menu Tamu. Tautan demo hanya bekerja di browser asal."],
    ["Apa bedanya RSVP dan QR check-in?",FAQ_ITEMS.find(item=>item.q==="Apa bedanya RSVP dan QR check-in?")!.a],
    ["Apa yang terjadi jika QR habis?",FAQ_ITEMS.find(item=>item.q==="Kalau kuota QR habis?")!.a],
  ]],
  ["Pembayaran",[
    ["Mengapa status QRIS masih tertunda?", "Buka pesanan lalu pilih Cek status pembayaran. Jangan membayar dua kali. Di mode demo, gunakan Simulasikan lunas tanpa mentransfer uang."],
    ["Bagaimana memakai kupon dan referral?","Masukkan satu kupon di checkout dan periksa total akhir. Kode referral memberi komisi kepada pengajak. Kode tersebut tidak mengurangi harga."],
    ["Bagaimana menerbitkan setelah pembayaran?", "Pilih Publikasikan undangan, periksa informasi acara, lalu konfirmasi. Membayar saja belum menerbitkan undangan."],
  ]],
] as const;
export function Help() {
  const [q, setQ] = useState("");
  const filtered = HELP_TOPICS.map(([t, items]) => [t, items.filter((i) => [t,...i].join(" ").toLowerCase().includes(q.trim().toLowerCase()))] as const).filter(([, i]) => i.length > 0);
  return (
    <>
      <PageIntro eyebrow="Pusat bantuan" title="Bagaimana kami dapat membantu?" />
      <div className="mx-auto max-w-5xl px-5 pb-20 sm:px-8">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari topik bantuan..." className="h-12 bg-white" data-testid="help-search" aria-label="Cari topik bantuan" />
        <div className="mt-10 grid gap-10 sm:grid-cols-2">
          {filtered.map(([t, items]) => (
            <section key={t}>
              <h2 className="font-heading text-xl">{t}</h2>
              <ul className="mt-3 divide-y divide-charcoal/10 border-y border-charcoal/10 text-sm">{items.map((i) => <li key={i[0]} className="py-3"><details><summary className="cursor-pointer font-medium">{i[0]}</summary><p className="mt-2 leading-relaxed">{i[1]}</p></details></li>)}</ul>
            </section>
          ))}
          {filtered.length === 0 && <p className="text-sm text-charcoal/60">Topik tidak ditemukan. <Link to="/contact" className="text-olive underline">Hubungi kami</Link>.</p>}
        </div>
      </div>
    </>
  );
}

export function Contact() {
  return <>
    <PageIntro eyebrow="Kontak" title="Ada yang ingin ditanyakan?" lead="Sertakan nama desain atau nomor pesanan agar kami bisa membantu. Jangan kirim kata sandi, kode OTP atau data tamu."/>
    <div className="mx-auto max-w-7xl space-y-4 px-5 pb-20 sm:px-8">
      <a className="block text-lg underline" data-testid="contact-email" href={"mailto:"+BRAND.supportEmail}>{BRAND.supportEmail}</a>
      <Link to="/help" className={buttonVariants({variant:"outline"})}>Buka pusat bantuan</Link>
    </div>
  </>;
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
    ["Data tamu", "Rekap RSVP ditujukan untuk pemilik undangan. Nama dan ucapan yang tampil di buku tamu dapat dibaca pengunjung undangan."],
    ["Penyimpanan", "Demo menyimpan data pada browser ini, termasuk percobaan desain selama sesi dan hitungan aktivitas tanpa nama. Gunakan data fiktif."],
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
