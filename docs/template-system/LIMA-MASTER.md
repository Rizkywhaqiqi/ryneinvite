# Lima master RyneInvite

Satu master untuk setiap paket. Pilih desain di **Super Admin → Template Studio**. Untuk mencoba dengan data contoh, buka alamat pratinjau pada aplikasi yang berjalan. Isi undangan selalu berasal dari data acara.

| Essential | Alive | Story | Beyond | Infinity |
| --- | --- | --- | --- | --- |
| ![Ivory Garden](../../frontend/public/covers/ivory-thumb.webp) | ![Puspa Agung](../../frontend/public/covers/pawiwahan-thumb.webp) | ![Enchanted Journey](../../frontend/public/covers/garden-thumb.webp) | ![The Secret Manor](../../frontend/public/covers/manor-thumb.webp) | ![Little World](../../frontend/public/covers/island-thumb.webp) |
| Ivory Garden | Puspa Agung | Enchanted Journey | The Secret Manor | Little World |

| Desain dan manifest | Alamat pratinjau | Pengalaman tamu |
| --- | --- | --- |
| [Ivory Garden](../../frontend/src/features/studio/flagship/ivory-garden.json) | `/render/template/ivory-garden` | Undangan cat air dengan ranting dan kupu-kupu yang bergerak pelan. |
| [Puspa Agung](../../frontend/src/features/studio/flagship/puspa-agung.json) | `/render/template/puspa-agung` | Pendopo berukir, melati, kelopak jatuh dan gerak latar saat digulir. |
| [Enchanted Journey](../../frontend/src/features/studio/flagship/aurora-campfire.json) | `/render/template/enchanted-journey` | Pakis di kedua sisi bergerak membuka jalan. Kamera mengikuti guliran menuju gazebo di antara kunang-kunang. |
| [The Secret Manor](../../frontend/src/features/studio/flagship/aurora-afterglow.json) | `/render/template/the-secret-manor` | Dari pintu istana ke meja. Ketuk jam untuk jadwal, amplop untuk konfirmasi hadir dan bunga untuk ucapan. |
| [Little World](../../frontend/src/features/studio/flagship/melati-little-world.json) | `/render/template/pulau-melati` | Pulau dengan jalur empat arah, atau perjalanan menyamping di desa. Informasi acara muncul di dalam permainan. |

## Membuat variasi dari master

1. Pilih satu kartu master, beri nama baru, lalu sesuaikan kategori dan warna. Jika ingin menyimpan desain asli, buat variasi baru dari kartu master. Membuka revisi seri akan memperbarui seri itu saat diterbitkan.
2. Buka **Asset Pack & prompt AI**. Isi **Tema aset baru**. Misalnya *taman anggrek di kaki gunung saat fajar*.
3. Pilih gambar. Klik **Unduh gambar referensi** dan **Salin prompt gambar**. Pakai keduanya di generator gambar pilihanmu. Studio menyiapkan prompt, pembuatan gambar dilakukan di luar aplikasi.
4. Untuk ornamen, unggah hasil melalui **Ganti objek ini**. Untuk sampul, panorama atau peta, gunakan **Ganti gambar terpilih**. Latar bagian lain bisa diatur di pengaturan latar. Gunakan JPG, PNG atau WebP hingga 2 MB. Simpan transparansi objek dengan PNG atau WebP. Studio mengompresi gambar menjadi WebP.
5. Periksa nama panjang, posisi objek dan keterbacaan teks di beberapa ukuran layar. Coba **Baca langsung** di Story atau Beyond dan **Lewati interaksi** di Infinity. Uji juga saat pengurangan gerakan aktif.
6. Simpan draf, lalu klik **Validasi & tinjau** dan **Terbitkan desain**. ZIP hanya diperlukan untuk cadangan atau memindahkan draf beserta aset unggahan. Versi demo menyimpan perubahan di browser yang sama.

## Menjaga gerak dan interaksi

- Gunakan komposisi referensi sebagai patokan. Biarkan area tulisan cukup tenang. Hindari nama pelanggan, tanggal, tombol, partikel dan QR di gambar.
- Essential memakai animasi ornamen. Mulai Alive, atur latar per bagian, kedalaman, sorotan, partikel dan kamera di Cinematic Studio. Hindari menumpuk animasi pada formulir.
- Pada Beyond, siapkan pintu vertikal 9:16 dan meja horizontal 2:1. Pertahankan permukaan meja di 64–82% tinggi gambar. Pusat jam, amplop dan vas berada di 19%, 50% dan 81% lebar bingkai, dengan tinggi 72%. Tiga objek tersebut mempunyai gambar transparan masing-masing. Mengganti gambarnya mempertahankan tujuan tombol dan waktu animasi.
- Pada Infinity, pilih mode sebelum mengunggah aset. Pergantian mode mereset peta dan panorama, dengan opsi **Urungkan**. Peta berbentuk persegi, jalan dan rintangan harus tetap pada koordinat yang sama. Desa horizontal memakai panorama 2:1 dengan jalur di 72% tinggi. Validasi rasio tidak memeriksa bentuk jalan. Jalankan karakter dan coba semua tujuan setelah mengganti peta.
- Ubah gerak, bingkai kunci dan jalur kamera hanya bila ingin mengubah koreografi. Peta dengan jalur baru memerlukan pembaruan data navigasi dan pengujian tabrakan.

## Catatan integrasi

- [Daftar master aktif](../../frontend/src/features/studio/flagships.ts) menentukan lima pilihan awal. Contoh generasi lama tetap tersedia untuk kompatibilitas. Publikasi baru dari Studio bisa menambah variasi di katalog.
- `edition: "signature-1"` memilih [aset bawaan](../../frontend/src/features/studio/signature.ts). Empat master sinematik memakai skema 6 dan Infinity skema 5. Berkas tanpa penanda edisi tetap memakai aset lama. Gambar unggahan memakai ID aset tersendiri.
- Simpan versi master dan aset bawaan secara tetap. Untuk edisi berikutnya, buat ID dan lokasi aset baru agar salinan terbit tetap utuh. Pisahkan informasi pelanggan, hak paket, token tamu dan catatan kehadiran dari manifest.
- Tahap backend membutuhkan katalog dan versi persisten, penyimpanan media, pemeriksaan paket di server dan penyimpanan draf. Pembayaran, publikasi serta pemindaian QR dalam demo belum menjadi transaksi produksi.
