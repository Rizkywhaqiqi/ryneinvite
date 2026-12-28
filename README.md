# RyneInvite

Platform undangan digital milik **PT RYNEPROJECT CREATIVE LABS**. Frontend menggunakan React, TypeScript, Tailwind CSS dan Vite.

## Menjalankan demo

Gunakan Node.js 24 dan Yarn Classic.

```sh
cd frontend
yarn install --frozen-lockfile
yarn dev
```

Buka http://localhost:3000. Data demo tersimpan di browser. Login, pembayaran, publikasi dan check-in belum terhubung ke backend produksi. Gunakan data fiktif.

## Menguji alur pembeli

Buka beranda dan pilih Pernikahan, Khitanan atau Ulang Tahun. Tekan **Coba demo**, isi data contoh, lalu masuk untuk melanjutkan. Periksa harga dan desain sebelum menyimpan draf ke editor. Gunakan simulasi pembayaran tanpa transfer uang. Lengkapi jadwal serta profil sebelum terbit.

Di halaman harga, setiap paket memiliki tautan ke demo. Lihat [cakupan dan batas demo](frontend/IMPLEMENTATION_STATUS.md).

## Pemeriksaan

Jalankan `yarn typecheck`, `yarn lint` dan `yarn build` di folder `frontend`. Hasil build berada di `frontend/dist`.

Untuk pengujian antarmuka, biarkan server pengembangan aktif dan jalankan dari root proyek di terminal lain:

```sh
cd tests
yarn install --frozen-lockfile
yarn playwright install chromium
yarn playwright test --project=desktop --project=mobile
```

## Dokumentasi

- [Lima master, Template Studio dan contoh manifest](docs/template-system/README.md)
- [Roadmap dan harga](plan/plan.md)

- [Frontend dan akun demo](frontend/README.md)
- [Kontrak API](frontend/API_CONTRACT.md)
- [Target performa](frontend/PERFORMANCE_BUDGET.md)
