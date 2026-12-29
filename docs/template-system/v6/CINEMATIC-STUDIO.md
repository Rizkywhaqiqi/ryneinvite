# Cinematic Studio v6

Studio ini untuk pembuat master di Super Admin. Pelanggan memakai formulir undangan yang sudah ada. Data contoh, identitas pelanggan dan daftar tamu berada di luar berkas desain.

## Membuat desain

1. Masuk sebagai Super Admin, lalu pilih **Template Studio** di halaman `/admin/templates`. Pilih master sinematik atau impor ZIP atau JSON. Klik **Buka Cinematic Studio**.
2. Pilih bagian undangan di kiri. Di HP, geser deretan alat secara horizontal. Pilih **Tambah aset** lalu seret ornamen pada kanvas. Penggantian gambar mempertahankan titik gerak, durasi dan transformasi. Foto sampul pelanggan bisa menjadi sumber dinamis untuk layer.
3. Pilih **Gerakan**. Gunakan preset atau tambah keyframe. Geser badan klip untuk mengubah jeda, tepi kanan untuk durasi, dan berlian di tengah untuk waktu keyframe. Penggeser di panel memberi kontrol yang sama. Putar semua layer di bagian tersebut bersama-sama.
4. Atur transisi, warna, teks, foto, latar dan efek. Untuk efek berbasis gulir, timeline menyimulasikan progres. Gunakan **Mode tamu** untuk menilai jarak gulir sebenarnya dan menguji tombol. Uji lebar 360, 768 dan 1200 px, nama panjang, fitur opsional dan mode minim gerak.
5. **Simpan draf** menyimpan desain di browser tanpa menutup editor. Gunakan **Terapkan & kembali** atau panah kiri untuk kembali ke daftar master. Escape menutup bantuan, tampilan diperbesar atau mode tamu terlebih dahulu. Gunakan nama berbeda sebelum menyimpan salinan. Ekspor ZIP sebagai cadangan sebelum membersihkan penyimpanan atau berpindah perangkat.
6. Di aplikasi, gunakan **Validasi & tinjau** lalu **Terbitkan desain** langsung dari draf. Tidak perlu ekspor atau impor ZIP jika sudah mengedit di aplikasi. Ini menambahkan versi katalog demo. Undangan lama tetap memakai versi yang sudah disimpan.

## Mengedit lebih cepat

- Tekan **Unggah** untuk menambah gambar langsung sebagai layer. **Ganti gambar** mempertahankan gerakan layer terpilih. Seret kotak hijau di sudut untuk mengatur ukuran. **Ke tengah** mengatur posisi ke 50% pada kedua sumbu. Klik angka di samping penggeser untuk mengetik nilai tepat lalu tekan Enter.
- **Salin ke…** membawa layer beserta gambar dan gerakannya ke bagian lain. Menyalin ke sampul menghapus aksi dan efek gulir pada salinan. Tautan yang menuju bagian salinan itu sendiri juga dilepas. Gunakan panah di atas kanvas untuk berganti bagian atau gulir isi undangan. Interaksi tamu hanya berjalan di **Mode tamu**.
- **Ctrl+S** menyimpan draf, **Ctrl+Z** mengurungkan, **Ctrl+Shift+Z** mengulangi dan **Ctrl+D** menduplikasi layer. Di Mac gunakan tombol Command. Saat fokus berada di kanvas, geser layer dengan panah, tahan Shift untuk langkah 5%, gunakan Delete untuk menghapus dan Spasi untuk putar atau jeda.
- Studio menyimpan hingga enam sesi pemulihan lokal setelah jeda pengeditan 400 ms. Satu sesi memakai kombinasi nama desain, paket dan seri. Menu **Pulihkan sesi** mengembalikan bagian, panel dan layer. Versi HTML membuka sesi pemulihan terbaru, lalu memakai draf terakhir jika tidak ada sesi. Menyimpan draf menghapus cadangan sementara yang sesuai. Draf manual tetap terpisah.
- Jika penyimpanan browser diblokir atau penuh, pertahankan tab terbuka dan gunakan **Ekspor ZIP** di bilah atas. Penyimpanan HTML lokal dapat berbeda menurut browser dan lokasi file. Gunakan ZIP untuk memindahkan desain.

## Empat contoh siap diimpor

| Master | Contoh v6 | Kemampuan |
|---|---|---|
| Essential | [Ivory Editorial](Ivory-Editorial.json) | Ornamen bergerak, foto sampul, transisi berbasis waktu, masker, bayangan, latar warna dan gradien |
| Alive | [Pawiwahan Agung](Pawiwahan-Agung.json) | Tambahan foto per bagian, blur, kilau, parallax, cahaya, partikel, gulir dan kamera hingga 150% |
| Story | [Aurora Camping](Aurora-Camping.json) | Ilustrasi bertahap, panorama, kamera hingga 220%, navigasi adegan dan mode baca |
| Beyond | [Aurora Lakeside](Aurora-Lakeside.json) | Film dengan objek yang mengarah ke bagian undangan seperti jadwal atau RSVP, kamera hingga 220% dan mode baca |

Panel yang terkunci menjelaskan batas paket. Essential dan Alive tidak mendapat QR check-in. Beyond versi game lama dan Infinity memakai editor master lama. Di v6, gulir langsung ke jadwal dan formulir tanpa bilah atas. Menu adegan tetap tersedia pada versi lama. Gerakan dan interaksi tidak menggandakan data acara.

## Alat dan batas penyimpanan

- **Aset dan gerakan** mendukung urutan layer, duplikasi, sembunyikan, rotasi, posisi, skala, opasitas, preset, jeda, durasi dan kurva gerak. Maksimum 12 layer per master, 2–8 keyframe per layer. ID dipertahankan saat ganti gambar. Posisi dasar dihitung terhadap bagian, sedangkan geser keyframe dihitung terhadap ukuran aset.
- **Transisi** mendukung pudar, tumpuk, geser, zoom dan tirai sesuai paket. Zoom in kecil ke normal memakai 72% → 100% (`zoomIn`). Zoom in mendekat (`zoomDeep`) memakai 100% → 135% pada latar sehingga tulisan dan tombol tetap utuh. Keduanya mengikuti durasi, kurva dan pemicu yang dipilih. Sampul dipicu waktu. Di bagian lain, rentang gulir bisa mengatur kapan transisi selesai. Gerak berhenti di luar layar dan ketika tab disembunyikan. Preferensi sistem untuk mengurangi gerakan tetap dihormati.
- **Latar, parallax dan kamera** mengatur fokus, gerak, kedalaman bertanda dan titik awal serta akhir. Kamera pada sampul bergerak otomatis. Kamera bagian dalam mengikuti gulir. Mulai Alive, pilih **Bagian undangan → Latar → Ilustrasi atau foto → Unggah latar** untuk setiap bagian. Halaman dalam mengikuti sampul hingga diberi gambar sendiri lewat `layers.header`. Khusus Aurora Lakeside, panorama bawaan tetap terpisah dari sampul. Setiap adegan memakai panorama atau latar khusus; isi tidak menggunakan panel latar besar tambahan. Pilih **Pulihkan latar master** untuk kembali ke bawaan. Panorama utama Beyond tersedia di bagian penggantian aset Template Studio.
- **Gaya, masker dan cahaya** mengatur warna global, font judul dan isi, ukuran judul, potongan gambar, gelap dan terang. Pastikan judul dan tombol tetap terbaca di atas latar. Jangan menutup formulir dengan ornamen.
- **Musik** memakai lagu bawaan Taman Senja. Admin dapat mendengarkan, mengatur status awal, volume dan pengulangan. Pemutaran undangan dimulai atas tindakan tamu. Unggahan pribadi pelanggan tetap tersedia mulai Alive dan tidak dibagikan melalui paket template.
- **Interaksi** memilih tujuan internal yang tersedia. Objek tidak menangkap klik bila tujuan tidak ada atau disembunyikan. Tidak ada JavaScript atau URL aksi bebas.
- **Partikel** mencakup kelopak, cahaya, salju dan daun. Maksimum 20 per bagian. Atur jumlah, ukuran, warna, arah angin dan durasi jatuh. Peringatan bobot merupakan perkiraan, bukan hasil uji HP fisik.
- Gambar JPG, PNG transparan atau WebP maksimal 2 MB dan 16 MP. Gambar dikonversi ke WebP dengan sisi terpanjang 1024 px. ZIP STORE maksimal 2 MB terdiri atas manifest 32 KiB dan hingga 14 WebP unik. Gambar yang sama dipakai ulang. Skrip, CSS dan HTML impor tidak dijalankan.

## Versi HTML lokal

Dari direktori `frontend`, jalankan `node portable/build.mjs` setelah menginstal dependensi proyek. Hasilnya ada di `dist-portable/RyneInvite-Cinematic-Studio-v6.html`. Salinan ini memakai komponen React dan validator yang sama dengan aplikasi. Buka file hasil unduhan di Chromium dengan penyimpanan lokal aktif. Pada penggunaan pertama, halaman awal membuka Beyond. Tekan panah kiri untuk memilih master, mengatur nama, menguji data contoh, memuat draf atau memindahkan ZIP. HTML tidak berisi akses admin server atau fitur penerbitan. Impor ZIP ke versi aplikasi yang mendukung v6 cinematic untuk menerbitkan.

## Integrasi dan pengujian

- Manifest v6 dengan `cinema` berisi gaya global, pengaturan audio, peta bagian dan peta gaya per ID di `motionTracks`. Kontrak ada di `frontend/src/features/studio/cinema.ts`. V6 lama tanpa `cinema` tetap khusus Essential. Upgrade membuat salinan dari master sinematik v4–v6. Berkas HTML studio lama tidak dapat diimpor sebagai manifest.
- Data master divalidasi saat diedit, diimpor dan diterbitkan. Pelanggan tidak dapat mengganti jalur gerak atau hak paket melalui adapter demo. Backend tetap harus memeriksa sesi, pemilik aset, versi dan hak setiap permintaan. Penyimpanan saat ini lokal.
- Di `frontend`, jalankan `npm run build`, `npm run typecheck`, `npm run lint`, dan `npx vitest run`. Jalankan aplikasi di port 3000 lalu di `tests` jalankan `npx playwright test --project=desktop --project=mobile`. Periksa juga ekspor dari versi HTML dan impor ke aplikasi dengan penyimpanan kosong.
- Uji HP fisik, otorisasi lintas akun, penyimpanan bersama, pemulihan, performa produksi dan deployment masih terpisah.
