# API uji RyneInvite

Worker ini berdiri terpisah dari aplikasi demo. Jalankan npm ci dan npm test dengan Node 24. Tes memakai SQLite dalam memori dan respons DOKU tiruan. Akun demo frontend tidak memberikan hak akses API.

Untuk staging privat, gunakan worker.mjs sebagai entrypoint, database D1 kosong dengan schema.sql sebagai DB dan bucket R2 privat sebagai MEDIA. Atur ISSUER, JWKS dan AUDIENCE dari penerbit token OIDC RS256 yang tepercaya. Pasang DOKU_ID dan DOKU_SECRET sandbox lewat penyimpanan secret Worker. Jangan masukkan kunci ke GitHub. Daftarkan endpoint HTTPS /api/doku pada sandbox. Hanya sandbox yang dipanggil kode ini.

- POST /api/drafts menerima title, tier, template dari lima desain awal. GET /api/drafts/{id} membaca milik pemegang token.
- PUT dan GET /api/drafts/{id}/cover menyimpan WebP privat sampai 2 MB. Pengecekan header awal saja. Wajib dekode, batasi dimensi dan olah ulang sebelum distribusi publik.
- POST /api/drafts/{id}/checkout mengajukan QRIS sandbox berdasarkan harga awal di server. POST /api/doku memeriksa tanda tangan, waktu, nomor pesanan dan nominal. Notifikasi sukses berulang tidak mengubah waktu lunas.

Paket minimum mengikuti urutan Essential, Alive, Story, Beyond, Infinity. Worker memeriksa desain dan versi saat membaca draf, sebelum checkout dan sebelum menerima konfirmasi pembayaran. Draf lama yang tidak cocok mendapat respons 409. Pengujian mencakup semua 25 pasangan paket dan desain awal. Registri ini belum mencakup semua desain dari Studio.

## Serah terima frontend Studio v5

Baca [kontrak API](../frontend/API_CONTRACT.md) dan [panduan Studio v5](../docs/template-system/v5/Panduan-Studio-v5.md) sebelum memasang adapter sungguhan. Registri sandbox saat ini bukan registri manifest v5; perlu sinkronisasi lima paket, versi immutable dan validasi slot di server. Tidak ada migrasi database atau deployment yang dilakukan oleh tahap frontend ini.

## Sebelum membuka penjualan

Hubungkan login dan adapter frontend, samakan katalog dan versi harga server termasuk promo serta upgrade, lengkapi publikasi, izin media, batas permintaan, pemulihan pesanan tertunda, RSVP dan QR atomik. Verifikasi kontrak dengan akun sandbox termasuk retry, pembatalan dan rekonsiliasi. Uji pemulihan backup, pembatasan biaya, akses pelanggan berbeda, beban dan HP fisik. Siapkan rollback sebelum mengarahkan domain. Jangan mengaktifkan tombol simulasi atau akun demo di situs produksi.
