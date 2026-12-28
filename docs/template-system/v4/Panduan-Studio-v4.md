# RyneInvite · Panduan Studio v4

## Cara paling cepat

1. Di aplikasi yang sudah memakai Studio v4, masuk sebagai admin demo. Buka **Template → Template Studio** di `/admin/templates`. Untuk mencoba tanpa instalasi, buka berkas HTML Studio yang disertakan di kit dengan Chrome atau Edge. Versi lepas berjalan lokal tanpa audio.
2. Pilih satu kartu desain. Untuk memuat kiriman desainer, gunakan **Impor ZIP / JSON**. Ekstrak kit sekali, lalu pilih **satu** ZIP di folder ZIP atau satu berkas di folder JSON. Jangan unggah seluruh kit ataupun HTML.
3. Ganti nama dan kategori. Pilih palet, aksen, gerak, ukuran judul dan gambar. Semua contoh awal memakai pernikahan. Untuk khitanan atau ulang tahun, ganti kategori dan sesuaikan ilustrasi. Aplikasi mengganti profil pasangan dengan penyelenggara.
4. Di **Latar yang diedit**, pilih bagian. Unggah foto baru atau klik gambar yang sudah ada. **Pakai ilustrasi bawaan** memberi latar dari desain dasar. **Hapus latar bagian** mengembalikan warna polos. Untuk melihat bagian terpilih, buka isi undangan dan gunakan tombol di atas pratinjau. Bagian harus aktif dan berisi data.
5. Periksa sampul, isi, teks panjang dan tombol pada lebar 360, 768 dan 1200 piksel. Layar sempit menyesuaikan pratinjau kecil. Geser mendatar untuk pratinjau lebar. Isi kolom uji hanya dengan data fiktif. Nama contoh tidak diekspor.
6. **Simpan draf** untuk melanjutkan nanti. Gunakan **Ekspor ZIP** untuk cadangan. Studio menampilkan 30 draf terakhir. Menyimpan dengan nama dan seri yang sama memperbarui draf tersebut.
7. Pilih **Validasi & tinjau** lalu **Terbitkan desain**. Perubahan setelah validasi perlu ditinjau ulang. Di aplikasi, periksa hasilnya di katalog `/templates` pada browser yang sama. File HTML lepas menyimpan hasil di riwayat lokal. Untuk memindahkannya, ekspor ZIP dan impor di Studio aplikasi.
8. Untuk revisi, klik **Muat versi** di riwayat, edit dan terbitkan versi baru. Versi sebelumnya masuk arsip. Untuk memulihkan tampilan lama, terbitkan kembali versi itu. Gunakan **Duplikasi** jika ingin membuat produk lain. **Sembunyikan** menarik desain dari katalog demo.

## Enam desain untuk lima paket

| Desain | master | scene | family | Pengalaman tamu |
| --- | --- | --- | --- | --- |
| Ivory Editorial | essential | ivory | cinematic | Undangan gulir dengan ilustrasi cetak, tipografi klasik dan gerak masuk |
| Pawiwahan Agung | alive | pawiwahan | cinematic | Gapura Jawa, cahaya keemasan dan gerak berlapis saat menggulir |
| Aurora Camping | story | aurora | cinematic | Prolog, waktu dan tempat dari jadwal aktif dengan ilustrasi langit, pegunungan dan tenda |
| [Aurora Lakeside](Aurora-Lakeside.json) | beyond | aurora-film | cinematic | Panorama perkemahan dengan nama, jadwal, lokasi dan tombol RSVP |
| Pixel Adventure | beyond | pixel | game | Pilih bintang untuk membuka informasi dalam peta desa |
| Little World | infinity | little | game | Ketuk peta pulau atau arahkan karakter dengan tombol dan papan ketik |

### Aurora Lakeside

Buka `/preview/aurora-lakeside?event=pernikahan` untuk mencoba demo. Di Studio pilih **Beyond → Aurora Lakeside** atau impor contoh JSON pada tabel. File lepas Studio v4 yang dibuat sebelum penambahan desain ini belum mengenali `aurora-film`. Gunakan versi aplikasi yang sudah menyertakan panorama.

Sampul dan latar bagian undangan bisa diganti. Panorama di dalam film memakai dua ilustrasi bawaan. Wajah dalam ilustrasi tetap sama. Film mengambil judul, sambutan, profil, semua jadwal yang ditampilkan beserta zona waktunya, dan pesan penutup dari isi undangan. Contoh pernikahan menampilkan akad dan resepsi. Pelanggan bebas mengatur jumlah jadwal sendiri. Gambar, video contoh dan musik pribadi tidak disertakan dalam JSON.

Tekan **Buka Undangan** untuk memulai. Gunakan panah untuk berpindah adegan. Tombol jadwal dan RSVP hanya muncul bila bagiannya aktif. Gerak lembut dan preferensi pengurangan gerakan memakai perpindahan manual. Tamu selalu dapat menggulir ke isi undangan. Jika gambar gagal dimuat, informasi acara tetap terbaca.

### Pilihan permainan

Dua game memakai peta 2D. Little World memakai ilustrasi bergaya diorama. Tamu bisa memilih **Lewati interaksi**. RSVP, petunjuk arah dan informasi acara tetap memakai bagian undangan yang sama. Efek gulir mengikuti dukungan browser. Pengaturan kurangi gerakan di perangkat menonaktifkan animasi dekoratif.

## Aturan desain dan data

- Satu produk mewarisi perilaku satu model. Paket minimum melekat pada model. Paket lebih tinggi boleh memilih desain di bawahnya. Mengganti nama saja tidak membuka kemampuan paket lain.
- Essential mendukung foto sampul, pembesaran, posisi dan ukuran judul. Mulai Alive, latar tiap bagian, buram dan kilau tersedia. Di editor pelanggan, pilih foto sampul atau nomor foto di galeri yang ditampilkan. Nomor mengikuti urutan foto. Jika foto tidak tersedia, aplikasi kembali ke desain dasar.
- Gambar peta bisa diganti di Studio pada Pixel Adventure dan Little World. Susunan titik interaksi mengikuti model. Periksa kecocokan ilustrasi dengan posisi tombol.
- Aset master dapat dipakai ulang. Simpan foto pribadi, nama, jadwal, rekening, kontak, musik, tamu dan QR di fitur undangan terpisah. Gunakan hanya aset yang hak pakainya sudah diperiksa.
- Studio ini adalah frontend demo. Menghapus data browser dapat menghapus aset dan draf. Ekspor ZIP sebelum pindah perangkat atau membersihkan browser. Publikasi belum menyinkronkan desain ke pengguna lain. Backend perlu memvalidasi ulang hak akses, isi berkas, versi, lisensi dan kepemilikan sebelum penjualan langsung.

## Kontrak untuk pembuat template

Salin JSON contoh dari paket yang sesuai. Gunakan UTF-8, maksimum 4.096 byte. Semua bidang contoh wajib kecuali lapisan selain cover. Properti tambahan ditolak.

| Bidang | Nilai yang diterima |
| --- | --- |
| schema | Angka 4. Studio tetap dapat membaca format lama 1 sampai 3 |
| master, scene, family | Ikuti satu baris pada tabel di atas |
| name | 3–48 karakter berupa huruf, angka, spasi, titik, ampersand, apostrof atau tanda hubung |
| category | ID kategori aplikasi, misalnya cat-wedding, cat-khitanan atau cat-birthday |
| palette, accent | sage, royal atau editorial dan warna heksadesimal enam digit seperti #625234 |
| motion, titleScale | soft atau full dan bilangan bulat 80–120 |
| asset | Kosong untuk ilustrasi bawaan, atau ID aset sampul yang dipilih melalui Studio |
| layers | Wajib memiliki cover. Mulai Alive boleh menambah opening, couple, schedule, countdown, story, gallery, dresscode, rsvp, gift, contact, closing dan guestbook. map hanya untuk game |
| worldTitle, start | Khusus game dan wajib diisi. Nama dunia 3–40 karakter dan salah satu dari opening, schedule, gallery atau rsvp |

Tiap lapisan memuat tepat lima properti. Contoh potongan untuk latar jadwal di Alive atau lebih tinggi

```json
{"asset":"","blur":4,"glare":12,"focus":70,"zoom":110}
```

Semua angka bulat. Buram 0–16 piksel, kilau 0–50 persen, posisi vertikal 0–100 dan pembesaran 100–200 persen. Di cover, asset lapisan selalu kosong karena ID sampul berada di tingkat atas. Essential hanya memakai cover dengan blur dan glare nol.

### Aset dan ZIP

- Unggah JPG, PNG atau WebP maksimal 2.000.000 byte dan 16 megapiksel. Studio menulis ulang gambar menjadi WebP dengan sisi terpanjang 1024 piksel atau kurang. Jika gambar sangat rumit, perkecil sebelum unggah.
- Gunakan ZIP hasil ekspor Studio. ZIP maksimum 2.000.000 byte, metode STORE tanpa kompresi, tanpa komentar, tanpa entri direktori dan tanpa berkas tambahan. Akar berisi manifest.json. Gambar khusus disertakan sebagai assets/&lt;SHA-256&gt;.webp, maksimal 300.000 byte per gambar. Studio memeriksa struktur, CRC, ID dan hasil dekode gambar.
- Lima ZIP bawaan hanya memuat manifest karena ilustrasi sudah disertakan dalam Studio. Kit menyediakan salinan WebP secara terpisah untuk pengembangan. JSON dari desain khusus hanya merujuk aset di browser asal. Pakai ZIP untuk transfer.
- HTML, JavaScript, CSS, SVG unggahan, tautan aset, font dan audio eksternal tidak diterima sebagai isi paket. Jika ZIP ditolak, buka JSON di Studio, pilih ulang aset, lalu ekspor dengan tombol Studio. Jangan mengompres ulang secara manual.

### Contoh instruksi untuk AI

> Gunakan JSON contoh yang saya lampirkan sebagai pola RyneInvite v4. Pertahankan master, scene, family dan semua properti wajib. Buat satu variasi bertema taman sore untuk kategori cat-wedding. Gunakan asset kosong untuk gambar yang akan saya pilih di Studio. Jangan menambah properti, kode, data pribadi atau tautan. Kembalikan satu objek JSON valid saja. Periksa rentang angka sesuai panduan Studio.

Perubahan warna, gambar dan efek dapat dibuat di Studio. Perilaku baru seperti kendaraan, peta bertingkat atau misi tambahan perlu pengembangan komponen aplikasi. Perbarui model, validator, contoh dan tes browser bersamaan.
