# RyneInvite — Roadmap produk dan produksi template

Status: rencana pengembangan, bukan klaim implementasi. Frontend React/TypeScript existing dipertahankan. Bagian roadmap baru ini mengungguli asumsi lama yang bertentangan pada lampiran historis di bawah.

## P0 — Ryne Template Production System

Keputusan produk: satu platform, template adalah produk reusable; identitas, konten, media dan data tamu pelanggan terpisah. Gunakan pendekatan hybrid: master renderer dan mekanisme baru melalui kode yang direview; variasi produk melalui konfigurasi dan aset di Template Studio tanpa deployment aplikasi. Tidak membangun full visual builder dari awal.

### P0.1 Audit dan kontrak teknis
- Audit renderer, schema-driven editor, registry, tier, mock adapters dan API contract existing; gunakan kembali yang kompatibel.
- Dokumentasikan kontrak data binding lintas kategori (pernikahan, khitanan, ulang tahun sebagai fokus awal), manifest berversi, registry komponen/action, kemampuan master, format aset, kompatibilitas dan fallback. Pisahkan data publik dan privat; jangan masukkan data tamu privat ke cache publik.
- Buat docs/template-system/README.md, ARCHITECTURE.md, TEMPLATE_STANDARD.md, MANIFEST_SPEC.md, DATA_BINDING.md, COMPONENT_REGISTRY.md, ASSET_STANDARD.md, MOTION_GUIDE.md, INTERACTION_GUIDE.md, 3D_GUIDE.md, IMPORT_EXPORT.md, VERSIONING.md, SECURITY.md, PERFORMANCE.md, TESTING.md, PUBLISHING.md, AI_DEVELOPMENT_GUIDE.md; panduan master Essential, Alive, Story, Beyond, Infinity; AGENTS.md sebagai pintu masuk coding agent. Sertakan contoh manifest valid/invalid, starter pack dan acceptance tests. Nama file dapat disesuaikan untuk menghindari duplikasi dokumentasi.
- Schema dan validator harus konsisten dengan dokumentasi; perubahan engine wajib memperbarui kontrak dan tes.

### P0.2 Master renderer modular
| Paket | Harga | Kemampuan master |
|---|---:|---|
| Ryne Essential | Rp49.000 | Layout klasik/editorial |
| Ryne Alive | Rp79.000 | Motion, transisi, parallax |
| Ryne Story | Rp129.000 | Ilustrasi, karakter, scene |
| Ryne Beyond | Rp199.000 | Interaksi, semi-game, trigger/action/state |
| Ryne Infinity | Rp249.000 | 3D, kamera, lighting, hotspot |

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
6. Lengkapi master motion, ilustrasi, semi-game, 3D dan koleksi berkualitas; iterasi paralel sesuai kapasitas.
7. Ryne Memories, expiry/renewal dan retensi.
8. Superadmin, biaya aktual, backup/restore, CI/CD, rollback, keamanan dan load testing sebelum launch. Keamanan dan monitoring dasar dimulai sejak fondasi, bukan ditunda.

## Aturan bisnis terbaru
- Lima paket dan harga pada tabel di atas menggantikan tiga paket lama. Masa aktif 180 hari sejak publikasi pertama, upgrade tidak reset masa aktif. Draft tidak mengonsumsi masa aktif.
- Essential tanpa QR; Alive mulai 100 QR tamu; tambahan 100 QR Rp15.000 untuk paket yang mendukung QR. QR dihitung per pass unik, bukan per view atau scan. Kuota Story/Beyond/Infinity 250/500/1000 masih usulan.
- Akses berulang dan berbagi undangan tanpa kuota komersial per view, dengan proteksi abuse; RSVP dan Ryne Memories semua paket. Galeri 6–20 foto, pembagian 6/8/12/16/20 masih usulan untuk paket menengah.
- Harga renewal, batas orang per pass, retensi draft, grace period, refund, kapasitas musik, referral dan detail migrasi paket lama belum final. Jangan hardcode keputusan terbuka sebagai kebijakan final.
- Harga publik jelas, bahasa Indonesia sederhana, nama/tagline paket tetap Inggris. Tidak menjanjikan performa, HPP atau kapasitas yang belum diuji.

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
