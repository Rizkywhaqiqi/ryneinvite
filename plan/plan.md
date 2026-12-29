# RyneInvite — Roadmap produk dan produksi template
## Aturan produk yang berlaku untuk pembelian baru

Paket menentukan kuota dan membuka semua desain di bawahnya. Essential sampai Beyond menggunakan cinematic; Beyond adalah film interaktif dengan formulir dalam adegan. Infinity menggunakan dunia permainan 2D/2.5D. Desain game Beyond lama tetap kompatibel. Tidak membangun 3D penuh atau server khusus tiap undangan. Musik sendiri, blur dan kilau tersedia mulai Alive.

Acuan terbaru: [standar produk](../docs/template-system/PRODUCT-AND-ASSET-STANDARD.md), [panduan Studio v5](../docs/template-system/v5/Panduan-Studio-v5.md) dan [kontrak API](../frontend/API_CONTRACT.md).

## Progres frontend sebelum integrasi backend

- [x] [Lima master aktif](../docs/template-system/LIMA-MASTER.md) untuk Studio, katalog dan demo paket. Setiap desain memiliki referensi gambar dan prompt yang bisa dipakai ulang.
- [x] Meja Beyond dengan tiga objek interaktif, gerak daun mengikuti guliran di Story dan pilihan dua mode permainan di Infinity.
- [x] Story dan film Beyond mengikuti gulir, memuat informasi satu kali, menyediakan akses langsung dan mode baca.
- [x] Little World memiliki avatar, kamera mengikuti gerak, gerak empat arah, kontrol tahan sentuh/keyboard, pencarian rute di jalur, collision titik kaki dan navigasi informasi. Desain game lama tetap tersedia.
- [x] Guest Pass QR terotorisasi pada browser demo, akses sebelum sampul, simpan QR, kuota sesuai paket, tanpa kuota kunjungan ulang.
- [x] Studio v5, prompt per master, slot panorama yang divalidasi, peta 1:1, ekspor/import ZIP, kompatibilitas v1–v4, preview tiga ukuran, variasi aset tanpa mengubah gerak.
- [x] Dokumentasi serah terima dan contoh manifest v5.
- [x] Motion Studio Essential v6: layer ornamen per bagian, keyframe, easing, playhead, aset pengganti, ZIP dan runtime bersama (demo browser). Lihat [panduan](../docs/template-system/v6/MOTION-STUDIO.md).
- [x] [Cinematic Studio v6](../docs/template-system/v6/CINEMATIC-STUDIO.md) untuk empat master sinematik di demo Super Admin. Aset, gerakan, transisi, latar, palet dan tipografi, timeline multitrack, parallax, kamera, pratinjau, audio, masker dan cahaya, interaksi serta partikel. Tersedia empat contoh JSON dan versi HTML lokal dengan ekspor ZIP.
- [ ] Review kualitas lima master di HP fisik dan perluas koleksi variasi komersial secara bertahap.
- [ ] Backend tahap 1: sesi, katalog/manifest immutable, database/otorisasi dan draf berversi.
- [ ] Backend tahap 2: media, publikasi lintas perangkat, izin tamu, RSVP dan guestbook.
- [ ] Backend tahap 3: QRIS sandbox, webhook, rekonsiliasi, entitlement dan scan QR atomik.
- [ ] Production readiness: tes keamanan, backup/rollback, kapasitas, biaya, performa perangkat fisik dan deployment.

Checklist frontend di atas berlaku untuk demo, bukan klaim layanan produksi. Catatan rencana lebih lama di bawah mengikuti standar produk terbaru bila bertentangan.

## Pricing & Profitability Engine — keputusan harga 28 Desember 2026

Harga pada kedua tabel di bawah adalah target produk terbaru, menggantikan harga lama. Launching adalah harga promo awal; durasi dan kuota kampanye belum ditetapkan. Semua paket aktif 180 hari sejak publikasi pertama. Biaya layanan pelanggan Rp0; perusahaan menanggung biaya gateway. Tidak ada biaya tersembunyi.

- Target margin sebelum pajak minimal 50% setelah HPP, operasional, diskon dan referral; bukan jaminan laba aktual. Target HPP perencanaan 30–35% dari harga launching, termasuk gateway; ukur biaya nyata dan hindari penghitungan ganda.
- Parameter awal simulasi (belum final): komisi referral 5% dari pembayaran aktual setelah diskon, voucher tambahan maksimal 10%, satu voucher per transaksi, tanpa penumpukan voucher. Referral hanya untuk transaksi valid; gagal/refund tidak berhak, rekonsiliasi dan reversal wajib. Kelayakan promo pada harga launching perlu validasi Profit Guard.
- Profit Guard menghitung pendapatan setelah diskon, komisi, biaya gateway, HPP dan alokasi operasional; margin = (pendapatan aktual - komisi - seluruh biaya)/pendapatan aktual. Simulasikan skenario sebelum aktivasi promo; tolak konfigurasi di bawah target margin kecuali override berotorisasi dengan alasan dan audit. Estimasi dan biaya aktual ditampilkan terpisah.
- Superadmin mengatur harga, periode promo, komisi dan batas voucher melalui konfigurasi berversi tanpa deploy; backend authoritative, snapshot harga/entitlement saat checkout, audit perubahan dan perlindungan transaksi existing. Jangan mengubah harga pesanan lunas secara retroaktif.
- Motion dasar wajib semua paket; Alive dibedakan dengan cinematic journey 2.5D, bukan sekadar jumlah animasi. Uji prototipe dan budget performa sebelum finalisasi mekanisme.
- Acceptance: tes harga lima paket, promo aktif/kedaluwarsa, referral, refund, pembulatan rupiah, idempotensi, margin guard, biaya layanan nol, dan konsistensi katalog/checkout/invoice/admin. Harga upgrade lintas promo dan renewal masih perlu keputusan.

## P0 — Ryne Template Production System

Keputusan produk: satu platform, template adalah produk reusable; identitas, konten, media dan data tamu pelanggan terpisah. Gunakan pendekatan hybrid: master renderer dan mekanisme baru melalui kode yang direview; variasi produk melalui konfigurasi dan aset di Template Studio tanpa deployment aplikasi. Tidak membangun full visual builder dari awal.

### P0.1 Audit dan kontrak teknis
- Audit renderer, schema-driven editor, registry, tier, mock adapters dan API contract existing; gunakan kembali yang kompatibel.
- Dokumentasikan kontrak data binding lintas kategori (pernikahan, khitanan, ulang tahun sebagai fokus awal), manifest berversi, registry komponen/action, kemampuan master, format aset, kompatibilitas dan fallback. Pisahkan data publik dan privat; jangan masukkan data tamu privat ke cache publik.
- Buat docs/template-system/README.md, ARCHITECTURE.md, TEMPLATE_STANDARD.md, MANIFEST_SPEC.md, DATA_BINDING.md, COMPONENT_REGISTRY.md, ASSET_STANDARD.md, MOTION_GUIDE.md, INTERACTION_GUIDE.md, 3D_GUIDE.md, IMPORT_EXPORT.md, VERSIONING.md, SECURITY.md, PERFORMANCE.md, TESTING.md, PUBLISHING.md, AI_DEVELOPMENT_GUIDE.md; panduan master Essential, Alive, Story, Beyond, Infinity; AGENTS.md sebagai pintu masuk coding agent. Sertakan contoh manifest valid/invalid, starter pack dan acceptance tests. Nama file dapat disesuaikan untuk menghindari duplikasi dokumentasi.
- Schema dan validator harus konsisten dengan dokumentasi; perubahan engine wajib memperbarui kontrak dan tes.

### P0.2 Master renderer modular
| Paket | Launching | Reguler | Kemampuan master |
|---|---:|---:|---|
| Ryne Essential | Rp49.000 | Rp69.000 | Layout editorial modern, motion dasar |
| Ryne Alive | Rp99.000 | Rp129.000 | Cinematic scroll, parallax multilayer, kamera virtual 2.5D |
| Ryne Story | Rp149.000 | Rp189.000 | Ilustrasi, karakter, scene |
| Ryne Beyond | Rp199.000 | Rp249.000 | Film interaktif, trigger/action/state, formulir dalam adegan |
| Ryne Infinity | Rp249.000 | Rp299.000 | Dunia 2D/2.5D dengan karakter, lokasi dan kamera |

Mulai dengan satu master representatif per tingkat sebagai target awal, tambah master berdasarkan kebutuhan. Jumlah koleksi belum final. Lazy-load modul yang diperlukan; Essential tidak memuat engine 3D. Animasi/rendering di browser, skip/reduced motion dan fallback informasi acara. Pilihan library final berdasarkan audit dan benchmark, bukan kewajiban mengganti stack.

### P0.3 Asset Library dan Template Studio
- GitHub menyimpan engine, registry, validator dan master code; R2 direncanakan untuk aset reusable; database menyimpan manifest, referensi aset, versi dan status produk.
- Upload aset dengan otorisasi, batas ukuran, verifikasi isi/format, sanitasi SVG, validasi GLB/tekstur/kompleksitas, deduplikasi hash, optimasi, thumbnail dan pemeriksaan lisensi. Pisahkan aset perusahaan dari media pelanggan. Jangan hapus aset yang masih direferensikan versi aktif.
- Studio internal: pilih/duplikasi master, ubah aset/layout/theme/motion/scene/interaksi/kamera yang didukung, kategori, paket minimum, thumbnail, preview responsif, draft, validasi, review, publish, unpublish katalog dan rollback. Editor pelanggan terpisah, hanya personalisasi konten yang diizinkan.
- Import/export paket konfigurasi dan aset; tidak menjalankan script/HTML bebas. Batasi ukuran ekstraksi, path traversal, referensi eksternal dan kompleksitas. Sandbox preview dan validasi server-side sebelum publikasi.
- Versi template dan master immutable setelah publikasi; undangan existing dipin ke versi kompatibel. Pembaruan tidak otomatis mengubah undangan lama. Produk baru berbasis master existing tidak memerlukan deploy ulang; mekanisme baru tetap melalui review, tes dan deploy.
- Developer Center superadmin: panduan master, schema, starter pack, asset guidelines, validator, version history dan AI guide; satu sumber dokumentasi agar tidak drift.

### P0 acceptance gates
- Satu master dapat menghasilkan minimal dua variasi produk berbeda tanpa perubahan source code/deploy (setelah backend publikasi tersedia).
- Data dua pelanggan terisolasi, aset bersama tidak diduplikasi, tidak ada script arbitrer.
- Manifest invalid/aset berbahaya ditolak; preview dan publish hanya versi valid; rollback tidak merusak undangan existing.
- Uji mobile/tablet/desktop, perangkat rendah, aksesibilitas, fallback 2D/3D, dan performance budget existing; tetapkan budget tambahan untuk scene/3D berdasarkan pengukuran.
- Dokumentasi, contoh dan validator lulus bersama. Tidak mengklaim siap production sebelum tes nyata.

## Roadmap integrasi platform
1. Konsolidasi keputusan produk dan audit frontend existing (P0).
2. Kontrak template, master awal, prototipe Studio/Asset Library dan revisi lima paket (P0).
3. Backend, database, autentikasi, isolasi tenant, storage, otorisasi dan publikasi template nyata; Cloudflare Workers/R2 dan pilihan database/runtime dievaluasi.
4. DOKU QRIS, webhook terverifikasi, idempotensi, checkout dan publikasi undangan.
5. RSVP, link personal/kelompok, QR check-in atomik dan petugas terbatas.
6. Lengkapi master motion, ilustrasi, semi-game, eksplorasi 2D dan koleksi berkualitas; iterasi paralel sesuai kapasitas.
7. Ryne Memories, expiry/renewal dan retensi.
8. Superadmin, biaya aktual, backup/restore, CI/CD, rollback, keamanan dan load testing sebelum launch. Keamanan dan monitoring dasar dimulai sejak fondasi, bukan ditunda.

## Aturan bisnis terbaru
- Lima paket dan harga pada tabel di atas menggantikan tiga paket lama. Masa aktif 180 hari sejak publikasi pertama, upgrade tidak reset masa aktif. Draft tidak mengonsumsi masa aktif.
- Essential dan Alive tanpa QR. Story mulai 100 QR tamu; tambahan 100 QR Rp15.000 untuk paket yang mendukung QR. QR dihitung per pass unik, bukan per view atau scan. Kuota Story, Beyond dan Infinity untuk pembelian baru adalah 100, 300 dan 600.
- Akses berulang dan berbagi undangan tanpa kuota komersial per view, dengan proteksi abuse; RSVP dan Ryne Memories semua paket. Galeri 6–20 foto, pembagian saat ini 6/8/12/16/20 per paket.
- Harga renewal, batas orang per pass, retensi draft, grace period, refund, kapasitas musik, referral dan detail migrasi paket lama belum final. Jangan hardcode keputusan terbuka sebagai kebijakan final.
- Harga publik jelas, bahasa Indonesia sederhana, nama/tagline paket tetap Inggris. Tidak menjanjikan performa, HPP atau kapasitas yang belum diuji.

## Master product specification — konsolidasi pembahasan sebelumnya

### Produk, harga dan komunikasi
| Paket | Tagline | Launching | Harga reguler | Galeri | QR tamu |
|---|---|---:|---:|---:|---:|
| Ryne Essential | Simply beautiful. | Rp49.000 | Rp69.000 | 6 | Tidak tersedia |
| Ryne Alive | Bring your moments to life. | Rp99.000 | Rp129.000 | 8 | Tidak tersedia |
| Ryne Story | Every moment tells a story. | Rp149.000 | Rp189.000 | 12 | 100 |
| Ryne Beyond | More than an invitation. | Rp199.000 | Rp249.000 | 16 | 300 |
| Ryne Infinity | An unforgettable experience. | Rp249.000 | Rp299.000 | 20 | 600 |

Harga launching dan reguler terbaru, rentang galeri 6–20, Story mulai 100 QR dan add-on Rp15.000/100 QR adalah keputusan produk. Satu platform, satu akun/editor/backend; kategori acara terpisah dari gaya visual dan tipe interaksi. Fokus awal pernikahan, khitanan, ulang tahun; kandidat berikutnya aqiqah, lamaran, anniversary, wisuda, perusahaan, keagamaan, umum. Tidak perlu sub-brand atau aplikasi native.
- Semua paket: 180 hari sejak publikasi pertama, RSVP, buku tamu, personalisasi nama, link personal/kelompok, akses berulang tanpa biaya per view, Ryne Memories. Batas teknis anti-abuse tetap berlaku. Tidak menjual penghapusan watermark atau biaya per share; usulan hapus add-on galeri dan penjualan satuan lama, migrasi perlu keputusan.
- UI clean premium, interaktif, responsif, tanpa emoticon dekoratif; nama/tagline Inggris, penjelasan harga, tombol, FAQ, notifikasi bahasa Indonesia sederhana. Tampilkan harga reguler dan launching yang berlaku secara transparan; jangan tampilkan harga referral sebagai harga paket. Add-on QR tidak masuk tabel harga publik utama. Jelaskan perbedaan RSVP, kuota QR, jumlah orang hadir dan kunjungan.
- Revenue: paket, upgrade, add-on QR, renewal. Kandidat lanjutan custom domain, kolaborasi, marketplace, layanan desain; bukan syarat MVP.

### Customer journey dan siklus hidup
- Explore → Create → Customize → Preview → Pay → Publish → Share → Celebrate → Preserve. Katalog/preview tanpa login; login untuk simpan draft. Wizard paket dulu tetap dapat digunakan; dari katalog preselect template dan paket minimum. Editor schema-driven sesuai kategori, autosave debounce, undo/redo, preview mobile/tablet/desktop, media compression.
- Status draft, paid-unpublished, published, expired, archived, deleted; pembayaran dan status publikasi terpisah. Jam aktif dimulai pada publikasi pertama, edit/unpublish/upgrade tidak reset. Renewal menambah masa aktif sesuai aturan yang akan ditetapkan. Usulan 3 draft gratis, pengingat H-30/H-7/H-1, grace 30 hari; belum final. Retensi paid-unpublished juga perlu ditentukan.
- Sebelum bayar ganti paket bebas dengan validasi template; sesudah bayar upgrade selisih harga reguler (contoh Essential ke Alive Rp60.000 dan Alive ke Story Rp60.000), pertahankan URL, data tamu, masa aktif dan konten yang kompatibel. Preview sebelum ganti template. Downgrade/refund belum final; jangan menghapus data ketika fitur berubah.
- Undangan publik: informasi acara, countdown, peta, galeri, musik opsional, RSVP, buku tamu dan moderasi, cerita sesuai kategori, amplop digital hanya informasi rekening pemilik acara (bukan perantara dana), video/livestream eksternal. Tamu tanpa login, skip interaksi, reduced motion, fallback informasi inti.

### Guest management dan QR
- Link publik, personal dan kelompok menggunakan renderer yang sama; personalisasi nama bukan kuota QR. Hindari data sensitif di URL/log; token acak aman untuk akses pass. Tidak membuat halaman/server per tamu. RSVP semua paket; proteksi spam, batas teknis dan pagination.
- Daftar tamu CRUD, import/export Excel, RSVP dan statistik, moderasi. QR hanya Story ke atas. Add-on 100 pass Rp15.000, kelipatan tanpa diskon volume saat ini; Essential dan Alive upgrade dahulu. Aktif setelah pembayaran terverifikasi, tidak reset masa aktif, pass lama tetap valid.
- Satu pass unik untuk individu/pasangan/keluarga; pemilik menentukan kapasitas orang, batas maksimum belum final. Kuota berdasarkan pass diterbitkan, bukan jumlah scan/orang/view. Group RSVP dapat menerbitkan pass jika berhak dan kuota tersedia. Saat kuota habis undangan tetap dapat dibuka dan pass existing tetap berlaku.
- Scanner browser HP/tablet, pencarian dan check-in manual, petugas dengan akses terbatas tanpa password owner, statistik kehadiran. Validasi atomik multi-device, cegah over-admission dan replay; dukung partial check-in keluarga sebagai rancangan yang perlu diuji. Owner mengelola koreksi/ekspor. Excel fallback jika internet buruk, bukan klaim offline sync.
- Dashboard/FAQ menjelaskan kuota terpakai/tersisa, jumlah orang RSVP dan hadir aktual. Unduh/simpan pass sebagai usulan UX.

### Media dan Ryne Memories
- Galeri opsional, foto cover/profil terpisah dengan batas tersendiri; usulan max upload asli 10 MB, resize 1600px, target rata-rata WebP 200 KB, lazy-load, validasi backend; angka perlu benchmark. Tidak simpan original tanpa kebutuhan. Bersihkan media pengganti yang tidak direferensikan. Musik dan total storage perlu keputusan. Tidak host video sendiri pada MVP.
- Semua paket mendapat Ryne Memories: arsip ZIP HTML offline, foto tersimpan, workbook RSVP/buku tamu, data kehadiran untuk paket QR. Gunakan modul existing dan uji offline untuk motion/2D/3D sebelum menjanjikan kesetaraan penuh. Arsip tidak boleh memuat data privat tamu ke halaman publik. Retensi media terbatas, notifikasi sebelum penghapusan, renewal/download selama grace jika disetujui; retensi transaksi mengikuti kewajiban hukum terpisah.

### Infrastruktur, pembayaran dan keamanan
- Pertahankan React/TS/Vite dan service adapters. Kandidat Cloudflare Workers + D1 + R2/CDN, evaluasi Rust vs TS berdasarkan benchmark, database berdasarkan kebutuhan dan batas layanan; Better Auth/Google OAuth kandidat, OTP/email biaya perlu verifikasi. Jangan deploy layanan baru tanpa keputusan teknis.
- Public snapshot/cache CDN tanpa query DB per view jika memungkinkan; pisahkan API auth/editor/payment/RSVP/QR/admin. Cache key tidak membocorkan data privat; invalidasi saat edit/publish/expire. Upload langsung R2 dengan URL sementara berotorisasi dan validasi sebelum digunakan. Tidak ada Worker/database per undangan, server-side rendering 3D per frame, polling per detik, WebSocket untuk semua tamu, Redis/Kubernetes/microservices tanpa kebutuhan.
- DOKU QRIS: invoice backend, harga/entitlement server authoritative, webhook signature verification, idempotency, rekonsiliasi, status pending/failed/expired/retry, jangan percaya status client. Status merchant dan tarif aktual perlu verifikasi.
- Tenant isolation, RBAC customer/superadmin/staff, session aman, CSRF/XSS/IDOR protection, sanitasi komentar, rate limit/bot protection, audit log, token QR aman, privacy/terms/refund/licensing, secret management, backup/restore, migrasi dan rollback. Jangan log data sensitif. Tes negatif lintas tenant dan concurrency QR/payment.
- Skalabilitas berdasarkan trafik aktual: CDN/cache hit, CPU/request, storage/ops, DB reads/writes, indeks, pagination, quota dan billing alerts. Evaluasi partisi database saat batas nyata mendekat. Free tier untuk tahap awal jika sesuai; upgrade berdasarkan kebutuhan, bukan jumlah pelanggan semata. Uji bertahap hingga skenario 10.000 concurrent opens (static vs dynamic dipisah), bukan jaminan kapasitas. Monitor dari awal, jangan otomatis mematikan undangan pelanggan lunas karena alert biaya.

### Superadmin, HPP dan operasi
- Pertahankan dashboard/admin existing; hubungkan data nyata: pelanggan, undangan, template, paket/harga/kuota, transaksi, rekonsiliasi DOKU, refund bila kebijakan final, moderasi, audit, support, feature flags, backup/recovery. Pengaturan produk berversi agar hak pelanggan existing terjaga.
- Profit Guard: model pendapatan per paket, upgrade, add-on, renewal; HPP gateway, Workers CPU/request, R2 storage/ops, DB, email, backup, support, biaya desain/lisensi, CAC, pajak dan overhead dipisah. Bedakan omzet, margin kontribusi dan laba bersih. Simulasi terdahulu bukan tagihan aktual; verifikasi tarif resmi, kurs, pajak dan workload sebelum menetapkan angka. Tidak menjanjikan margin 80% atau biaya Cloudflare tertentu. Usulan cadangan 5% omzet untuk infrastruktur belum disetujui.
- Monitoring aktif invitations, request, CPU, cache hit, storage, database, biaya aktual dan forecast; usulan alert 50/75/90/100% kuota/budget, kalibrasi berdasarkan layanan. Tidak perlu full accounting/payroll/CRM pada MVP.

### Dokumentasi dan release gates
- Konsolidasikan PRODUCT_SPEC, BUSINESS_RULES, ARCHITECTURE, CUSTOMER_FLOW, SECURITY, COST_MODEL, DEVELOPMENT_ROADMAP, ACCEPTANCE_CRITERIA, DECISION_LOG; gunakan struktur docs/template-system di atas, update README, memory/SPEC.md, API_CONTRACT dan IMPLEMENTATION_STATUS saat implementasi agar tidak bertentangan. Dokumen roadmap ini menjadi acuan sementara, bukan klaim file tersebut sudah dibuat.
- Gap audit kode existing, test typecheck/lint/build/E2E desktop/mobile, unit/contract/integration tests, payment sandbox, concurrency, security, performance budget, restore drill, staging, CI/CD dan rollback sebelum production. Pertahankan desain existing yang baik; tidak redesign total atau rewrite tanpa alasan.
- Keputusan terbuka: renewal, batas orang/pass, draft/paid-unpublished/grace retention, musik/storage, refund, referral, migrasi paket lama, pilihan runtime/database/auth, tarif DOKU/Cloudflare aktual, budget performa 2D/3D dan jumlah master/koleksi awal. Jangan menganggap usulan sebagai persetujuan.


---

## Lampiran historis — roadmap tiga paket sebelumnya
Bagian berikut dipertahankan sebagai referensi sejarah frontend; harga, masa aktif, tier dan asumsi yang bertentangan tidak berlaku sebagai target baru.

# RyneInvite — Alur "Pilih Paket Dulu" & Template Berjenjang

Alur pembuatan undangan dibalik: pelanggan memilih paket terlebih dahulu, lalu hanya melihat template yang tersedia untuk paket tersebut.
Paket yang lebih tinggi membuka lebih banyak template, dan pelanggan bisa naik paket kapan saja dengan membayar selisihnya.

## Untuk siapa
- **Pelanggan** yang membuat undangan: sejak awal tahu harga yang dibayar dan template apa saja yang didapat.
- **Pengunjung katalog publik**: bisa melihat semua template beserta label paketnya.
- **Superadmin**: menentukan paket minimum setiap template.

## Fitur inti & pengalaman

**1. Template berjenjang**
- Setiap template punya label **paket minimum**: Basic, Premium, atau Exclusive.
- Basic hanya mendapat template Basic. Premium mendapat Basic + Premium. Exclusive mendapat semua template.
- Label paket tampil di kartu template, di halaman detail, dan di pratinjau.

**2. Wizard baru: Paket → Jenis acara → Template → Isi detail → Pratinjau → Checkout**
- Langkah 1, **Paket**: tiga kartu paket berisi harga, masa aktif, batas foto, fitur, dan jumlah template yang didapat.
- Langkah 2, **Jenis acara**: pernikahan, lamaran, ulang tahun, dan lainnya.
- Langkah 3, **Template**: hanya template sesuai jenis acara yang tampil, dibagi dua kelompok:
  - template yang **tersedia** di paket terpilih;
  - template paket lebih tinggi yang tampil **terkunci** dengan tombol "Naik ke Premium/Exclusive". Menekan tombol itu langsung mengganti paket di wizard.
- Langkah 4–5: isi detail dan lokasi, lalu pratinjau. Isinya sama seperti sekarang.
- Checkout tidak lagi berisi pemilihan paket; paket sudah dipilih sejak awal. Tautan "Ganti paket" tetap ada di ringkasan pesanan.

**3. Katalog publik**
- Ada filter baru: **Semua / Basic / Premium / Exclusive**.
- Saat pengunjung menekan "Gunakan template ini" pada template Premium atau Exclusive, wizard terbuka dengan template itu terpilih dan paket otomatis disesuaikan ke paket minimumnya. Pelanggan tetap boleh memilih paket yang lebih tinggi.

**4. Naik paket (upgrade)**
- Tersedia dari detail undangan, editor, dan halaman pesanan.
- **Sebelum dibayar:** paket bebas diganti naik atau turun tanpa biaya. Jika diturunkan, template yang tidak lagi tersedia harus diganti dulu.
- **Sesudah dibayar:** hanya bisa naik. Pelanggan membayar **selisih harga reguler**, misalnya Basic → Premium Rp50.000. Pembayarannya lewat QRIS tiruan yang sama.
- Setelah upgrade lunas, template dan fitur paket baru langsung terbuka di editor. Fitur yang terbuka antara lain batas foto, video, dan kisah perjalanan.
- Pesanan upgrade tercatat sebagai pesanan tersendiri di riwayat pelanggan dan di admin.

**5. Editor**
- Panel "Ganti template" hanya menampilkan template sesuai paket. Template paket lebih tinggi tampil terkunci dengan ajakan naik paket.
- Bagian yang dibatasi paket diberi tanda kunci, misalnya galeri melebihi batas foto atau video di paket Basic.

**6. Admin**
- Form template mendapat isian **Paket minimum**.
- Daftar template admin menampilkan kolom dan filter paket.
- Daftar pesanan membedakan **Pesanan baru** dan **Upgrade**.

## Alur pengguna
1. Pelanggan menekan "Buat Undangan" dan memilih **Premium**.
2. Pelanggan memilih **Pernikahan**. Sebelas template tampil, dan tiga template Exclusive di antaranya terkunci.
3. Pelanggan memilih template, mengisi nama, tanggal, dan lokasi, lalu melihat pratinjau.
4. Di checkout, pelanggan memasukkan kode referral atau kupon, membayar QRIS tiruan, lalu menerbitkan undangan.
5. Kemudian pelanggan ingin template Exclusive. Ia menekan "Naik ke Exclusive", membayar Rp100.000, dan template Exclusive langsung bisa dipakai.

Alur dari katalog: pengunjung membuka template Exclusive dan menekan "Gunakan template ini". Setelah login, wizard terbuka dengan **Exclusive + template tersebut** sudah terpilih, dan pelanggan lanjut ke isi detail.

## Nuansa UI/UX
- Tetap memakai gaya editorial minimalis yang sudah ada: ivory, charcoal, olive.
- Kartu paket menjadi langkah pertama yang menonjol, dan Premium ditandai "Paling dipilih".
- Template terkunci tetap terlihat menarik, sedikit diredupkan, dengan ikon gembok kecil dan label paket. Tujuannya mengajak naik paket, bukan menyembunyikan.
- Selisih harga upgrade selalu ditampilkan jelas sebelum pelanggan membayar.

## Tahapan implementasi
- **Fase 1 (MVP, dikerjakan sekarang):**
  - label paket minimum di semua template;
  - wizard baru dengan urutan paket dulu;
  - template terkunci dengan tombol naik paket di wizard;
  - filter paket dan penyesuaian paket otomatis di katalog;
  - checkout tanpa langkah pilih paket;
  - upgrade berbayar selisih untuk undangan yang sudah lunas, termasuk ganti paket bebas sebelum bayar;
  - batasan template dan fitur sesuai paket di editor;
  - isian paket minimum di admin template;
  - pembedaan pesanan upgrade di admin dan pelanggan.
- **Fase 2:**
  - halaman perbandingan paket yang lebih detail, berisi tabel fitur dan contoh template per paket;
  - kode kupon khusus upgrade;
  - pengingat "naik paket" saat masa aktif hampir habis.
- **Fase 3:**
  - perpanjangan masa aktif dan paket kustom dari admin;
  - laporan konversi upgrade di Analitik/Keuangan;
  - semua aturan harga dan akses paket dipindah ke backend produksi.

## Asumsi
- Selisih upgrade dihitung dari **harga reguler**: harga paket baru dikurangi harga paket lama. Kode referral atau kupon tidak berlaku untuk upgrade di fase 1.
- Masa aktif setelah upgrade mengikuti paket baru, **dihitung dari tanggal pembayaran pertama**, tidak di-reset dari awal.
- Turun paket setelah lunas tidak diizinkan, dan tidak ada pengembalian dana.
- Template contoh yang sudah ada dibagi ke tiga paket secara merata. Template paling sederhana masuk Basic, dan template paling mewah masuk Exclusive.
- Harga paket tetap: Basic Rp100.000, Premium Rp150.000, Exclusive Rp250.000. Harga referral tetap tidak tampil di halaman publik.
- Pembayaran tetap **tiruan (QRIS mock)**. Seperti sekarang, belum ada pembayaran, login, atau backend sungguhan.
- Undangan contoh yang sudah ada tetap memakai paketnya sekarang. Jika templatenya ternyata di atas paketnya, undangan tetap bisa dipakai, tetapi tidak bisa pindah ke template terkunci lainnya.
