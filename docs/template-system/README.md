# Panduan master dan Template Studio

Implementasi frontend tahap pertama. Semua perubahan katalog, harga, undangan dan transaksi hanya berlaku pada penyimpanan browser demo. Gunakan data fiktif. Browser tamu di perangkat lain belum dapat mengambil undangan.

## Membuat desain

1. Login sebagai demo superadmin. Buka /admin/templates dan perluas Template Studio.
2. Pilih master dan kategori. Atur nama, palet, aksen, gerak dan sampul. Gunakan foto yang lisensinya mengizinkan distribusi ulang.
3. Simpan draf atau impor [contoh JSON](starter.json). Unggah kembali berkas sumber yang sama sebelum mengimpor JSON yang merujuk aset di browser lain.
4. Pilih Validasi & tinjau. Periksa ukuran 360, 768 dan 1200 piksel. Pastikan informasi acara bisa dibaca saat animasi dimatikan.
5. Terbitkan desain. Gunakan Duplikasi untuk desain independen. Untuk revisi, muat versi terdahulu, tinjau, lalu terbitkan sebagai versi baru. Versi sebelumnya diarsipkan dan undangan lama mempertahankan ID dan pengaturan yang telah disalin. Sembunyikan untuk menarik dari katalog. Browser demo belum menyimpan riwayat kode renderer.
6. Buka /templates dan periksa halaman detail, pratinjau, wizard dan editor pelanggan.

## Registry dan panduan tiap master

| Master | Contoh pada rute /render/template/ | Mekanisme dan batas prototipe |
| --- | --- | --- |
| essential | linen-sederhana | Animasi masuk teks dan bagian halaman. Jaga judul dan tanggal tetap terbaca tanpa gerak. |
| alive | botanical-elegance | Latar dan bingkai bergerak dengan scroll timeline jika tersedia. Gerak lembut menonaktifkan parallax. |
| story | senja-romantis | Ilustrasi SVG dengan pergantian adegan judul, acara dan lokasi. Gunakan jadwal pertama yang lengkap. |
| beyond | gala-emas | Tiga tombol bintang membuka sapaan. Status permainan lokal per tampilan. |
| infinity | lilin-keraton | Taman dengan karakter yang bisa digerakkan lewat sentuhan atau tombol panah. Kubus CSS dengan gestur geser dan empat tombol untuk judul, acara, lokasi dan pesan. Tidak menerima model GLB. |

InvitationRenderer menampilkan informasi inti, RSVP dan buku tamu. Journey dimuat terpisah untuk tiga tingkat atas. Keepsake hanya dimuat oleh Infinity. Gunakan prefers-reduced-motion dan sediakan tombol lewati. Anggaran perangkat acuan ada di [PERFORMANCE_BUDGET](../../frontend/PERFORMANCE_BUDGET.md). Pengujian browser desktop dan emulasi mobile belum mengukur ponsel kelas rendah.

## Koleksi dan pratinjau publik

Enam contoh memakai ilustrasi SVG lokal yang disertakan saat build. Desain ini dapat dipakai seperti produk lain di katalog. Daftar awal ada di [collection.ts](../../frontend/src/services/mock/collection.ts). Demo menambahkan ID yang belum tersedia saat membaca penyimpanan v4. Publikasi Studio tetap menggunakan manifest versi 2 dan aset raster.

| Desain | Acara | Paket | Alamat pratinjau |
| --- | --- | --- | --- |
| Hilal Keemasan | Khitanan | Essential | /preview/hilal |
| Telaga Senja | Pernikahan | Alive | /preview/telaga |
| Savana Jingga | Pernikahan | Story | /preview/savana |
| Naik ke Angkasa | Ulang tahun | Beyond | /preview/angkasa |
| Astara | Pernikahan | Infinity | /preview/astara |

Untuk desain dengan beberapa kategori, uji jalur /categories/khitanan hingga editor. Periksa bahwa judul, profil dan jadwal sesuai acara. Untuk menguji ulang tautan kampanye, terbitkan revisi Studio dan buka slug lama. Tautan katalog merujuk versi terbit dalam seri yang sama. Undangan tersimpan tetap memakai ID versinya.

## Kontrak dan keamanan

[manifest.ts](../../frontend/src/features/studio/manifest.ts) menerima schema 1 lama dan schema 2. Pada schema 2, family wajib cinematic untuk Essential sampai Story dan game untuk Beyond atau Infinity. Semua sembilan properti dalam starter wajib, tanpa properti tambahan. Nama 3–48 karakter, master sesuai kode paket minimum, kategori berupa ID yang dikenal, palet sage, royal atau editorial, aksen enam digit heksadesimal berawalan pagar, motion soft atau full. Asset kosong atau SHA-256 berkas yang tersedia di pustaka lokal. Manifest maksimal 4 KB saat diimpor. Contoh ditolak jika master diubah menjadi html, aset diisi URL, atau properti script ditambahkan. Browser demo hanya menerima JSON, tanpa ZIP, JS, SVG unggahan atau HTML bebas.

Sampul Studio menerima JPG, PNG atau WebP hingga 2 MB dan 16 MP. Browser memeriksa tanda pengenal berkas, mendekode dan menulis ulang sebagai WebP hingga 1024 piksel. Aset bersama disimpan menurut hash. Konten pelanggan disalin ke Invitation.content dan dibekukan dalam liveContent saat terbit. Nama tamu diambil dari token ketika halaman dibuka. Jangan masukkan data pribadi, URL token, rekening atau daftar hadir ke manifest maupun cache publik. Kuota localStorage dapat membatasi unggahan sebelum batas paket tercapai.

Editor memetakan pernikahan ke profil pasangan, khitanan dan ulang tahun ke profil penyelenggara. Data bersama menggunakan cover, organizer, schedules, gallery dan opening. Perubahan master baru memerlukan review kode dan pembaruan validator, dokumentasi, contoh dan tests/e2e. Jalankan pemeriksaan dari README proyek.

## Sebelum produksi

Sediakan validasi server, isolasi tenant, sesi, sandbox pratinjau, versi renderer permanen, penyimpanan aset dan validasi lisensi. Backend harus menghitung ulang harga serta margin, memverifikasi webhook, menangani retry, refund dan reversal, serta menerbitkan dan memindai pass secara atomik. Peran petugas, import Excel, sinkronisasi antarperangkat, retensi dan perpanjangan masih perlu implementasi. Arsip HTML berupa salinan ringkas. Uji kamera, unduhan offline, koneksi lambat, beban dan pemulihan sebelum rilis.

## Contoh produk dan personalisasi

Pendopo Purnama tersedia di /render/template/purnama. Ilustrasi pendopo dan taman dibuat dalam kode proyek. Taman Senja adalah instrumental AI 24 detik untuk demo. Periksa hak distribusi sebelum peluncuran komersial.

Simpan judul dan foto pelanggan di cover. Di theme, titleScale 80–120 dan zoom 100–200 memakai persen, focus 0–100 mengatur posisi vertikal. Mulai Alive, blur 0–16 piksel dan glare 0–50 persen. Musik memakai referensi song di IndexedDB browser dan kembali ke musik bawaan bila berkas lokal tidak tersedia. Penghapusan media lama, kontrol kuota server dan penguncian versi kode per undangan masih perlu diuji sebelum rilis.
