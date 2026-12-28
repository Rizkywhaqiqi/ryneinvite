# RyneInvite — Product & Master Asset Standard v1.0

Tanggal: 28 Desember 2026. Status: arah produk disepakati; spesifikasi implementasi berikut merupakan rancangan, bukan klaim fitur selesai. Dokumen ini menjadi acuan arah pengalaman terbaru jika catatan lama menggolongkan Beyond sebagai game.

## Identitas paket
| Paket | Harga launch | Pengalaman | Foto | Guest Pass QR |
|---|---:|---|---:|---:|
| Essential | Rp49.000 | Undangan elegan, scroll, motion lembut | 6 | — |
| Alive | Rp99.000 | Cinematic lebih hidup, parallax multilayer, cahaya, partikel, aset berlapis | 8 | — |
| Story | Rp149.000 | Cinematic lanjutan, kamera dan transisi adegan mengikuti scroll | 12 | 100 |
| Beyond | Rp199.000 | Interactive film, kamera dan atmosfer lebih maju, objek dapat ditekan, formulir terintegrasi dalam adegan | 16 | 300 |
| Infinity | Rp249.000 | Open world game 2D dengan perspektif yang memberi ilusi 3D, karakter dapat digerakkan | 20 | 600 |

Essential sampai Beyond memakai fondasi cinematic yang sama; kualitas motion, parallax, aset dan partikel meningkat sesuai tier. Beyond bukan game wajib. Infinity menggunakan game engine 2D/2.5D, perspektif isometric atau setara, sprite, depth sorting, kamera mengikuti karakter, collision dan kontrol sentuh/keyboard. Gerakan antarvarian boleh sama. Dua engine, satu visual core, satu business core, satu editor dan satu Studio. Paket lebih tinggi dapat memakai template lebih rendah dengan kuota paket yang dibeli. Masa aktif 180 hari sejak publikasi pertama. Musik sendiri serta blur/glare mulai Alive.

## Informasi dan QR
Satu sumber data dan satu penyajian informasi utama; jangan menumpuk badan undangan biasa setelah film/game. Interaksi membuka panel informasi dan formulir di dalam pengalaman. Sediakan akses cepat jadwal, lokasi, RSVP, dan Guest Pass tanpa harus menyelesaikan animasi atau game. Story: kartu dalam adegan; Beyond: kartu sinematik; Infinity: gerbang acara dan inventory/menu cepat. Penempatan tersebut adalah rekomendasi UX. QR individual/pasangan/keluarga memakai token unik, kapasitas, check-in parsial, validasi server dan pencegahan hitung ganda. Simpan kartu sebagai gambar; tamu tidak perlu login. Tambahan 100 Guest Pass Rp15.000 melalui dashboard. QR demo tidak boleh dianggap valid produksi.

## Master Template, Motion System, Asset Pack
Master mengunci struktur, scene, kamera, keyframe, easing, durasi, scroll mapping, parallax factor, transisi, anchor, posisi layer, hotspot, area aman UI, dan collision. Asset Pack mengganti foto/ilustrasi, background, karakter, ornamen, palet/font dan bentuk partikel dalam kontrak slot. Gerakan tidak perlu dibuat ulang untuk setiap tema. Master baru hanya bila perlu struktur, jalur kamera, motion, interaksi atau dunia baru. Business core RSVP, QR, guestbook, galeri, hadiah, pembayaran dan entitlement tidak boleh diganti oleh template.

Manifest master berversi perlu mendeskripsikan ID/versi/tier/engine, slot ID, ukuran/aspect ratio, format, transparansi, anchor/pivot, posisi dan kedalaman, safe area, batas gerak kamera, batas byte, perspektif dan pencahayaan. Untuk sprite: frame grid, arah, urutan frame, titik kaki dan collision. Nama field/schema final harus diselaraskan dengan implementasi yang ada; ini bukan format ZIP yang telah teruji.

## Prompt universal (dihasilkan Studio dari manifest aktual)
Buat Asset Pack baru untuk RyneInvite. Master: [MASTER_ID]; versi: [MASTER_VERSION]; paket: [PACKAGE]; tema: [THEME]; referensi: [REFERENCE]; spesifikasi: [ASSET_MANIFEST].

Tujuan: ubah identitas visual tanpa mengubah struktur, motion, kamera, navigasi atau fungsi undangan.
1. Pertahankan slot ID, dimensi, aspect ratio, anchor dan koordinat sesuai manifest.
2. Pertahankan perspektif, komposisi, arah gerak, pencahayaan dan kedalaman layer.
3. Jangan ubah keyframe, easing, durasi, parallax factor, camera path, scroll mapping atau transisi.
4. Pastikan objek tidak terpotong atau membuka area kosong saat kamera bergerak/zoom.
5. Pertahankan safe area teks, tombol, formulir, galeri dan QR.
6. Gunakan transparansi sesuai slot.
7. Sprite harus mengikuti frame grid, arah, titik kaki dan collision boundary.
8. Gunakan aset orisinal/berlisensi, konsisten dan ringan untuk mobile.
9. Jangan menambah JavaScript, dependensi, logika bisnis atau mengubah master.
10. Jika perubahan membutuhkan jalur kamera, struktur, hotspot atau motion baru, tandai kebutuhan Master Template baru.

Output: Asset Pack kompatibel, aset sesuai slot, thumbnail, metadata tema/palet dan laporan kesesuaian. Validasi dengan Studio sebelum publikasi; keluaran AI bukan bukti kompatibilitas.

## Roadmap Studio dan status frontend v5

Lihat [panduan implementasi v5](v5/Panduan-Studio-v5.md). Implementasi browser demo mencakup klasifikasi film Beyond, penggantian aset, prompt, slot rasio terpilih, ZIP, preview dan QR cepat. Checklist berikut menandai target lanjutan yang belum sepenuhnya terpenuhi; tidak menjanjikan ketersediaan produksi.
- [x] Audit master/renderer lama dan selaraskan klasifikasi Beyond menjadi interactive film; pertahankan kompatibilitas undangan lama.
- [x] Replace Assets tanpa perubahan motion.
- [x] Generate AI Prompt otomatis dari manifest aktual.
- [ ] Import Asset Pack ZIP dengan validasi versi, slot, format, dimensi, ukuran, transparansi, keamanan arsip dan aset.
- [ ] Preview semua adegan, viewport mobile/tablet/desktop, titik kamera ekstrem, hotspot dan formulir.
- [ ] Create New Master untuk perubahan mekanisme, dengan versioning dan rollback; pin versi undangan terpublikasi.
- [ ] Uji akses cepat QR, RSVP, tanpa duplikasi informasi, reduced motion, fallback, entitlement dan performa perangkat rendah.
- [ ] Efek visual client-side, tidak ada request server per scroll/frame; lazy load, kompresi, hentikan animasi saat tidak terlihat.

Target koleksi usulan: satu master matang per paket, sepuluh variasi aset per master (50 template); bukan komitmen jumlah atau status selesai. Prioritaskan kualitas lima master sebelum memperbanyak aset.

