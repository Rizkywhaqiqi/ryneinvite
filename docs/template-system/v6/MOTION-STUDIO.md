# Essential Motion Studio (v6)

Panduan ini membahas editor cepat lama. Gunakan [Cinematic Studio](CINEMATIC-STUDIO.md) untuk timeline multitrack, transisi, kamera, efek dan paket Essential hingga Beyond.

Di Template Studio pilih master Essential, lalu Aktifkan Motion Studio v6. Ini mengubah draf saja; versi lama tetap v1–v5. Pilih Tambah animasi, bagian (sampul, halaman dalam, atau section), ornamen bawaan atau unggah PNG transparan/JPG/WebP. Posisi relatif terhadap section, bukan ukuran layar tetap. Pilih preset atau susun keyframe melalui playhead; geser waktu keyframe, ubah X/Y relatif terhadap ukuran ornamen, rotasi, skala dan opasitas. Atur durasi, jeda, pengulangan dan easing. Putar/Jeda/Ulang untuk memeriksa layer; pratinjau undangan memperlihatkan semua layer secara langsung. Simpan draf atau validasi dan terbitkan versi baru.

Kontrak: Manifest schema 6 tanpa properti cinema hanya untuk Essential dengan masterVersion 1 dan sceneAssets kosong. motionTracks maksimal 12, ID unik, slot terdaftar, aset hash lokal atau kosong untuk daun bawaan. Durasi 300–20.000 ms; delay 0–5.000 ms; posisi 0–100%, ukuran 4–50%; 2–8 keyframe terurut unik dari 0 hingga 100%; x/y -100..100%, rotasi -180..180°, skala 20..180%, opasitas 0..100%. ZIP Studio STORE tetap maksimal 2 MB/15 entri; manifest v6 maksimal 32 KB, lama 4 KB; semua aset WebP hash dan divalidasi. Tidak memuat HTML/JS bebas.

Runtime menggunakan Web Animations API; tidak mengirim request per frame. Gerak dijeda di luar viewport atau tab tersembunyi; prefers-reduced-motion atau mode lembut menampilkan ornamen statis. Layer dekorasi tidak menangkap input; teks, jadwal, RSVP dan link tetap normal. Pelanggan tidak mengedit keyframe; master configuration disalin ke undangan, dan adapter demo menolak perubahan. Penggantian aset ornamen di Studio tidak mengubah keyframe. Latar per bagian, blur dan glare tetap mulai Alive.

Batas: bukan editor video bebas, tidak menganimasikan formulir atau teks penting, timeline saat ini satu layer terpilih dan preview semua layer ada di iframe; belum backend/storage lintas perangkat, belum pengujian ponsel fisik. Publikasi versi baru tidak mengubah undangan lama.
