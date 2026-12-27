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
