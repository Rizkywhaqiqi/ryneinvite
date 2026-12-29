# RyneInvite Launch Collection · 2026-12-29

Satu desain pilihan tiap paket, menggunakan dua runtime yang sudah ada. Koleksi ini memakai ilustrasi master bawaan (tidak mengunduh aset eksternal dan tidak menyimpan data pelanggan di manifest).

| Paket | Desain | Manifest | Pengalaman |
| --- | --- | --- | --- |
| Essential | Ivory Garden | v6 | Editorial botani, ornamen lembut dan transisi naik/pudar. |
| Alive | Puspa Agung | v6 | Tradisional keemasan, parallax, tirai, kelopak, zoom dan cahaya. |
| Story | Aurora Campfire | v6 | Perjalanan sinematik dengan gerak kamera, transisi berlapis, kilau dan QR pada undangan yang berhak. |
| Beyond | Aurora Afterglow | v6 | Sinema dan objek interaktif: jam → jadwal, surat → RSVP, bunga → ucapan. Popup hanya jika tujuan aktif; baca langsung tanpa klik objek. |
| Infinity | Melati Little World | v5 | Dunia 2.5D, empat arah, collision, navigasi peta dan opsi lewati interaksi. |

## Produksi
- Manifest kanonis: `frontend/src/features/studio/flagship/*.json`. Sumber gambar bawaan dari master yang dipilih; aset master tambahan diunggah lewat Studio dan hash-nya tersimpan terpisah.
- Admin: buka Template Studio → Koleksi pembuka → pilih desain. Edit, validasi, preview dan terbitkan sebagai versi/desain baru. Impor JSON juga bekerja; ZIP hanya cadangan portabel jika memakai aset unggahan.
- Palet, tipografi, gerak, posisi dan aset tidak menyimpan identitas pelanggan. Aplikasi mengikat detail acara dari model konten undangan yang sudah ada. RSVP, jadwal, dan ucapan menggunakan renderer yang sama.
- Jam, surat, bunga adalah sumber ornamen v6 terbatas (hanya Beyond). Ganti dengan gambar unggahan lewat sumber Ornamen master; target popup tetap bisa diedit. Tidak menerima URL aksi, HTML atau script pada manifest.
- Peta Infinity mempertahankan geometri master Little World; penggantian artwork peta harus mengikuti geometri jalur. Game v5 tidak dipaksa melalui editor cinematic v6.
- Lima ID dan slug baru sengaja digunakan agar undangan, desain terbit, pembelian, dan revisi lama tidak berubah. Demo harga dan koleksi unggulan menunjuk lima desain baru. Template lama tetap tersedia di katalog.
- QR tamu, pembayaran, auth, storage, publikasi nyata dan rundown kegiatan rinci bukan implementasi baru dalam koleksi ini. Pengujian menggunakan data fiktif dan tidak menyentuh transaksi atau deployment.

