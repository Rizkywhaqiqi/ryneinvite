# RyneInvite — Studio v5 dan serah terima frontend

## Produk awal

| Paket | Contoh master | Rute demo | Pengalaman |
| --- | --- | --- | --- |
| Essential | Ivory Editorial | /render/template/ivory-editorial | Gulir, motion dasar |
| Alive | Pawiwahan Agung | /render/template/pawiwahan-agung | Gulir, parallax, latar per bagian, musik pribadi |
| Story | Aurora Camping | /render/template/aurora-camping | Kamera mengikuti gulir, konten di dalam adegan |
| Beyond | Aurora Lakeside | /render/template/aurora-lakeside | Film interaktif, panorama, transisi kamera, formulir di adegan |
| Infinity | Little World | /render/template/little-world | Pulau perspektif 2.5D, karakter bergerak, kamera mengikuti, lokasi interaktif |

Beyond lama (Pixel Adventure) tetap dapat diakses agar desain lama tidak rusak. Harga dan demo utama mengikuti hierarki produk baru. Satu undangan menggunakan satu desain, satu himpunan data acara, satu editor. Hak QR berasal dari paket yang dibayar, bukan dari desain yang dipilih. Story 100, Beyond 300, Infinity 600. Essential dan Alive tanpa QR. Untuk undangan yang terbit, tamu yang memiliki Guest Pass valid dapat membuka, menyimpan dan menutup QR sebelum maupun sesudah membuka sampul. Membuka ulang tautan tidak mengurangi kuota. Cinematic mengikuti gulir tanpa navbar, rail, hamburger atau shortcut tetap; tautan Baca langsung di pembuka dan Lewati interaksi game tetap memperlihatkan isi penting dan formulir.

## Membuat variasi tanpa mengubah kode

1. Masuk demo superadmin, buka /admin/templates, pilih Template Studio dan master. Pilih kategori dan beri nama baru. Untuk membuat produk baru, duplikasi; untuk memperbarui produk, gunakan seri yang sama.
2. Pilih latar bagian dan unggah JPG/PNG/WebP maksimal 2 MB, maksimal 16 MP. Studio mengolah gambar ke WebP dengan sisi terpanjang 1024 px. Foto, palet, aksen, ukuran judul, fokus dan zoom dapat diatur. Buram, kilau dan latar per bagian mulai Alive. Essential hanya sampul. Peta little v5 tidak boleh di-zoom atau dipotong.
3. Buka **Asset Pack & prompt AI**, tulis tema baru (misalnya retro, tropis, atau Jawa), buat prompt dan salin. Lampirkan gambar master sebagai panduan komposisi ketika membuat aset orisinal. Prompt meminta gambar per slot, bukan kode baru.
4. Ganti slot yang cocok. Aurora Lakeside memiliki dua slot khusus berikut. Rasio diperiksa saat unggah, validasi serta impor ZIP; toleransi 1,5%. Pengaturan gerak dan koordinat kamera tetap milik renderer.

| Slot | Rasio dan komposisi |
| --- | --- |
| vista | 992:1586; danau di tengah, langit di atas, jalur di bawah |
| panorama | 2:1 (1774:887); acara di kiri, fokus pasangan x=0,42, cahaya x=0,53 y=0,85, objek kanan x=0,87 |
| map pada Little World | 1:1; pertahankan posisi jalan, kaki karakter dan hotspot dari gambar asli; focus=50, zoom=100, blur/glare=0 |

5. Simpan draf, validasi dan tinjau pada 360, 768 dan 1200 px. Gulir maju/mundur di film, cek formulir dan foto, buka semua lokasi game, uji mode baca dan gerak lembut. Pemeriksaan visual komposisi wajib: validator tidak bisa membuktikan posisi objek/lintasan secara visual.
6. Ekspor ZIP (manifest.json dan assets/*.webp beralamat SHA-256) sebagai cadangan. Impor ZIP di browser lain untuk memuat aset dan manifest; tinjau sebelum terbit. JSON saja tidak membawa gambar. Contoh konfigurasi tanpa aset kustom tersedia di direktori ini.
7. Terbitkan versi desain ke katalog demo. Undangan memakai ID versi yang dipilih, bukan revisi katalog terbaru. Arsipkan versi untuk menyembunyikan dari penjualan tanpa menghapus undangan lama.

Kontrak aktual berada pada [manifest.ts](../../../frontend/src/features/studio/manifest.ts), [assetSpec.ts](../../../frontend/src/features/studio/assetSpec.ts), [pack.ts](../../../frontend/src/features/studio/pack.ts), [library.ts](../../../frontend/src/features/studio/library.ts) dan [InvitationRenderer](../../../frontend/src/features/invitation-runtime/InvitationRenderer.tsx). Manifest v1–v4 masih didukung. v5 menambahkan masterVersion dan sceneAssets. Renderer dan data pelanggan tetap terpisah. Tidak ada impor JavaScript, HTML bebas, GLB atau peta dengan collision baru. Jika ingin mengganti jalur kamera, sprite, tata dunia atau mekanisme, buat master versi baru melalui kode dan pengujian. ZIP hanya membawa aset yang direferensikan. Preview, katalog dan versi yang diterbitkan masih tersimpan dalam browser demo.

## Batas tahap frontend

Story menggunakan gerakan kamera dasar mengikuti posisi gulir. Beyond menggunakan ilustrasi panorama berlapis dan efek kamera canvas; bukan video yang diputar otomatis. Little World adalah peta ilustrasi persegi dengan avatar, gerak empat arah (tekan/tahan panah atau keyboard), ketuk jalur untuk rute otomatis, collision titik kaki mengikuti jalur ilustrasi, dan kamera 2.5D yang dibatasi tepi dunia. Ketuk objek membuka informasi tanpa memindahkan avatar. Peta yang diganti harus mempertahankan lintasan dan posisi objek master; collision baru memerlukan master baru. Ini bukan engine 3D atau simulasi dunia besar. Navigasi langsung membuka panel informasi, termasuk RSVP, tanpa mengharuskan bermain. Master baru tetap pekerjaan pengembangan kode. Versi lama dipertahankan sebagai konfigurasi dan ID desain; penyimpanan renderer historis dan rollback produksi belum tersedia. Kualitas visual serta performa ponsel fisik masih perlu review. Lima master adalah fondasi koleksi, bukan 30 desain komersial yang sudah selesai.

## Gate berikutnya

Gunakan [API_CONTRACT](../../../frontend/API_CONTRACT.md) dan [handoff backend](../../../backend/README.md). Tidak boleh memakai akun mock, transaksi simulasi atau data browser sebagai sumber kebenaran produksi. Uji dua akun dan dua perangkat, transaksi QRIS sandbox, publikasi lintas perangkat, batas penyimpanan, pengujian QR paralel, pemulihan data, perangkat nyata dan kapasitas sebelum membuka penjualan.
