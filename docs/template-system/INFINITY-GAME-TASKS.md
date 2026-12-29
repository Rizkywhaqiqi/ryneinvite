# Infinity: dua bentuk permainan, satu sistem task

Referensi konsep milik Ryne: [gamesundangan](https://github.com/Rizkywhaqiqi/gamesundangan), side-scrolling dengan checkpoint horizontal dan modal. Tidak menggunakan ulang data pasangan, musik, gambar eksternal, Supabase, atau kode backend dari repo referensi.

## Model
- **Melati Little World** — eksplorasi peta perspektif 2.5D, empat arah, collision, sentuh jalur, kamera mengikuti karakter.
- **Aurora Trail** — perjalanan horizontal, dua arah, kamera mengikuti karakter dan titik checkpoint menurut urutan section aktif. Marker jauh mengarahkan karakter ke lokasi; setelah dekat, tekan Buka task. Panorama sementara memakai aset Aurora Camping yang telah dibundel. Admin dapat mengganti panorama 2:1 melalui slot master Studio; contoh manifest `v5/Aurora-Trail.json`.

Kedua model menggunakan runtime Infinity yang sama untuk dialog task, progres dibuka, informasi dan formulir. Tidak ada kewajiban menyelesaikan task agar dapat melihat acara. Daftar task dan mode baca langsung adalah alternatif aksesibilitas. Menutup dialog mengembalikan tamu ke posisi terakhir; form RSVP dan ucapan tetap ada di instance yang sama. Progres hanya sesi komponen, bukan data transaksi atau daftar hadir.

Guest Pass QR hanya muncul jika layanan yang sudah ada memberi token tamu dan kapasitas valid. QR dapat dibuka dari sampul, dari task di dunia, atau dari mode baca. Tidak ada perubahan pembayaran, kuota, autentikasi, atau server. Perubahan artwork peta Little World tetap wajib mengikuti geometri jalur master.

Ke depan: NPC, animasi karakter sprite sheet, aset panorama orisinal per tema, konfigurasi checkpoint khusus per master, dan task khusus rundown rinci. Belum ditambahkan saat ini.
