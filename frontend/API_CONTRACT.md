# RyneInvite · Frontend lima paket

Acuan aktif ada di [roadmap](../plan/plan.md) dan [panduan implementasi](../docs/template-system/README.md). Bagian lama di bawah disimpan sebagai referensi historis.

- PackagePlan memakai essential, alive, story, beyond dan infinity. Harga peluncuran, reguler, akhir kampanye, kuota dan revisi disimpan bersama pesanan. Kuota QR pembelian baru mengikuti urutan 0, 0, 100, 300 dan 600. HPP masih berupa simulasi. Tidak ada biaya layanan. Naik paket membayar selisih reguler.
- Pembayaran membuka publikasi. firstPublishedAt menandai awal 180 hari dan expiresAt tidak berubah saat publikasi ulang, upgrade maupun pembelian kuota. Draft belum memiliki kebijakan retensi final.
- Satu transaksi tambahan pada Story ke atas memberi 100 QR seharga Rp15.000. Penerbitan menghabiskan satu kuota per token. RSVP, kunjungan dan jumlah anggota keluarga dipisahkan. Semua paket memperoleh arsip ringkas.
- Versi demo v4 tidak memigrasikan data browser v3. QRIS, konfigurasi, publikasi, referral, check-in dan penjualan adalah simulasi. Belum ada endpoint produksi.

## Serah terima Studio v5 dan engine

Sumber kebenaran kontrak data adalah types/index.ts, manifest.ts, adapter services, dan [panduan v5](../docs/template-system/v5/Panduan-Studio-v5.md). Server katalog harus menyimpan versi template immutable: id, series, version, tier minimum, kategori, manifest (schema 5/masterVersion/sceneAssets/layers), referensi media, status, dan versi renderer kompatibel. Server memvalidasi slot, rasio, MIME melalui decode, ukuran, hash isi kanonik, kepemilikan aset, batas arsip, serta menolak skrip. Gunakan R2 privat/staging untuk upload dan aset tervalidasi beralamat hash. Jangan menerima data URL gambar dari frontend sebagai ID produksi. Ganti artwork()/upload() browser dengan resolver dan adapter media saat integrasi. Studio hanya untuk superadmin; frontend pengguna menerima manifest yang telah diproyeksikan. Jangan memasukkan identitas pelanggan ke aset master.

- Model penjualan/entitlement bersumber dari pesanan yang diverifikasi server. Master, scene, camera slots, tier, dan grant tidak dapat ditimpa oleh editor pelanggan. Perubahan tema/asset yang diizinkan diproses dengan allowlist.
- Publish menyimpan snapshot isi, media dan versi template/renderer, serta waktu kedaluwarsa yang konsisten. Gunakan optimistic concurrency, transaksi, dan audit log. Jangan terbitkan draf melalui URL preview.
- PublicInvitationApi tetap satu jalur semua engine. resolveGuest menghasilkan name dan seats terotorisasi; respons pribadi tidak boleh masuk cache. Untuk produksi gunakan token QR opaque terikat ke undangan dan pass; putuskan pemisahan token tautan dan token pemindaian (jangan gunakan identitas atau nomor kursi sebagai rahasia). Jika dipisah, perbarui GuestAccess dan GuestPass bersama-sama. Pemindaian server memeriksa status, kapasitas, duplikasi/idempotensi dan hak operator atomik. Public RSVP dan ucapan memiliki rate limit, validasi serta moderasi; pembukaan halaman tidak mengonsumsi kuota.
- Urutan integrasi: auth + DB + katalog/Studio → media/draf → publikasi/tamu/RSVP → checkout/webhook + QR → observability, backup, load test dan deploy. Semua efek kamera/scroll berjalan di klien tanpa panggilan per frame.
- Adapter demo saat ini memakai localStorage/IndexedDB; browser berbeda belum berbagi draf atau katalog. Worker sandbox yang terpisah masih belum mencakup seluruh kontrak v5. Migrasikan secara bertahap dan jangan aktifkan pembayaran nyata sebelum tes sandbox lulus.

## Batas data yang harus dipertahankan saat memasang API

Rute berikut merupakan rancangan untuk mengganti penyimpanan browser. Server perlu memeriksa kepemilikan, status, versi dan hak paket pada setiap tindakan. Demo belum memberikan isolasi akun di tingkat server.

| Operasi | Adapter demo | Kontrak produksi yang disarankan |
| --- | --- | --- |
| Baca undangan | publicInvitationService.getPublicBySlug | `GET /api/v1/public/invitations/:slug` mengembalikan id, slug, hideBrand dan content yang boleh ditampilkan. Kembalikan 404 jika belum terbit, dibatalkan atau kedaluwarsa. |
| Kenali tamu | publicInvitationService.resolveGuest | `POST /api/v1/public/invitations/:id/guest` menerima token dan mengembalikan name serta seats, atau null. Wajib terikat ke undangan. Respons privat memakai `Cache-Control: private, no-store`. |
| Simpan draf | invitationService.saveDraft | `PATCH /api/v1/invitations/:id` menerima templateId, title dan content dalam satu transaksi. Gunakan If-Match untuk revisi, tangani konflik 409. Draf tidak mengubah hasil terbit. |
| Ganti desain | invitationService.updateDraftSetup | `PATCH /api/v1/invitations/:id/setup` memeriksa kategori dan paket. Izinkan penggantian desain yang tercakup setelah lunas. Perubahan paket berbayar melewati proses upgrade. |
| Terbitkan | invitationService.publish | `POST /api/v1/invitations/:id/publish` memvalidasi pembayaran, data acara dan masa aktif, menyalin konten serta mengunci versi desain. Pertahankan firstPublishedAt dan expiresAt saat terbit ulang. |
| Desain internal | studioService.versions, publish, archive | Batasi ke superadmin. Validasi manifest dan kepemilikan aset di server. Terbitkan revisi baru dan arsipkan versi sebelumnya dalam satu transaksi. |

Halaman tamu menggunakan [PublicInvitationApi](src/services/publicInvitation.ts). Server harus menyusun sendiri data publik dengan daftar bidang yang diizinkan. Jangan kirim draf, metadata pemilik, data pembayaran, bagian tersembunyi, rekening tersembunyi atau data tamu lain. Jangan catat token pada log atau gabungkan hasil pencarian tamu dengan cache publik. Parameter to hanya mengatur teks sapaan. Satu tautan boleh dibuka berulang kali tanpa menerbitkan QR tambahan.

Pisahkan penyimpanan aset master, media pelanggan dan data tamu. Gunakan ID media untuk produksi. Hanya demo yang memakai gambar lokal dan lagu IndexedDB. Sebelum menghapus adapter demo, uji dua akun, dua perangkat, konflik revisi dan pembatalan publikasi. Terapkan pembatasan spam serta kuota RSVP di server dan pencatatan check-in secara atomik.

## Akses desain per undangan

- Essential hanya dapat memakai desain Essential. Paket lain membuka desain setingkat dan di bawahnya. Semua orang boleh melihat demo katalog. Memilih desain terkunci di editor hanya membuka pilihan upgrade.
- Setelah lunas, ambil paket dari transaksi untuk pemilik dan undangan yang sama. Pesanan tambahan QR, pesanan tertunda dan transaksi pemilik lain tidak memberi akses desain. Pembayaran upgrade mempertahankan tanggal terbit pertama dan tanggal kedaluwarsa.
- Periksa paket minimum dan master desain saat memilih, menyimpan, menghitung pesanan, mengonfirmasi pembayaran dan menerbitkan. Jangan mengandalkan perbandingan harga. Versi desain yang sudah sah saat dibeli tetap berlaku jika katalog berubah.
- Tautan lama dengan desain yang melampaui hak pembelian tetap menyajikan rincian acara dalam tampilan sederhana. Pemilik dapat memilih desain yang sesuai atau menyelesaikan upgrade sebelum menerbitkan. Data asli tetap tersedia selama pemulihan.
- `designGrant` mencatat desain dan paket minimum saat hak diperoleh. `liveTemplateId` merujuk ke desain yang terbit. `templateBlocked` adalah hasil pemeriksaan untuk tampilan pemilik. Backend harus menghitung dan menyimpan hak ini sendiri. Jangan menerima nilai tersebut dari klien.

Uji regresi ada di [entitlements.spec.ts](../tests/e2e/entitlements.spec.ts). Data demo masih bisa diubah di browser. Worker uji memiliki registri lima contoh yang terpisah dari katalog demo.

## Kontrak demo pembelian

- Katalog memproses pengurutan sebelum paginasi. published() mengambil halaman hingga selesai untuk pemilih desain frontend. Saat katalog membesar, gunakan filter dan paginasi server untuk setiap tampilan.
- Parameter event hanya memilih kategori yang didukung template. Pesan ryne:trial memindahkan nama, tanggal dan sampul antara induk dan iframe dengan origin dan sumber yang diperiksa. Data percobaan disimpan sementara di sessionStorage ketika pengguna melanjutkan.
- create menerima konten awal setelah pengguna masuk. Simpan judul, kategori, paket minimum dan desain bersama konten. Pratinjau wizard tidak menulis undangan. Saat publish, wajib ada judul, nama, tanggal dan lokasi setiap jadwal.
- Periksa batas kupon per pengguna dan pembelian pertama saat menghitung harga dan menyimulasikan pelunasan. Halaman hasil memeriksa status pesanan. Produksi membutuhkan verifikasi webhook, transaksi atomik, idempotensi dan otorisasi pemilik di server.

---

## Referensi historis sebelum lima paket

# RyneInvite — API Contract (draft, for the Rust + Cloudflare backend)

Status: **DRAFT**. Derived from the frontend mock adapters in `src/services/*.ts`; types live in
`src/types/index.ts`. All paths are relative to `/api/v1`. JSON, UTF-8, timestamps ISO-8601 UTC, money in
**integer Rupiah** (IDR, no decimals). Display timezone is Asia/Jakarta (WIB) — formatting is client-side only.

## Conventions

- **Auth:** Better Auth session cookie (httpOnly, Secure, SameSite=Lax). No bearer tokens in JS.
- **Lists:** `?page=1&pageSize=12&q=&sort=newest|oldest|<field>&dir=asc|desc` + resource filters →
  `{ items: T[], total, page, pageSize, totalPages }` (`Paginated<T>`).
- **Errors:** `{ error: { code, message, fields?: Record<string,string> } }` with HTTP 400/401/403/404/409/422/429/500.
  Frontend `ApiError` mirrors `code`/`status`. On 429 the client does not retry (see `lib/queryClient.ts`).
- **Idempotency:** `POST /orders`, `POST /withdrawals`, admin financial actions accept `Idempotency-Key`.
- **Audit:** every admin mutation that changes money, roles, commission or status requires a `reason` and writes an audit log.

## Auth — `authService`
| Method | Path | Body → Response |
|---|---|---|
| POST | `/auth/otp/request` | `{ email }` → `{ sent: true, expiresIn }` (sends email) |
| POST | `/auth/otp/verify` | `{ email, code }` → `Session` |
| GET | `/auth/google` → `/auth/callback` | OAuth redirect flow (Google) |
| GET | `/auth/me` | → `Session \| 401` |
| POST | `/auth/logout` | → 204 |

## Catalog (public) — `categoryService`, `templateService`, `packageService`, `contentService`
| GET | `/categories` · `/categories/:slug` |
| GET | `/templates?category=&style=&color=&tier=basic\|premium\|exclusive&q=&sort=` → `Paginated<Template>` (each has `tier` = minimum package) · `/templates/:slug` |
| GET | `/packages` → `Package[]` (regular prices only — referral prices are NEVER public) |
| GET | `/content/faq` · `/content/pages/:slug` |

## Invitations (customer) — `invitationService`
| GET | `/invitations` → `Paginated<Invitation>` · `/invitations/:id` |
| POST | `/invitations` `{ title, templateId, categorySlug, content }` → `Invitation` (status `draft`) |
| PATCH | `/invitations/:id` `{ content?, title?, slug? }` (autosave; `If-Match` version → 409 on conflict) |
| POST | `/invitations/:id/publish` → requires a paid, unexpired order (server-checked) |
| POST | `/invitations/:id/unpublish` · DELETE `/invitations/:id` |
| GET | `/invitations/slug-available?slug=` → `{ available }` |
| GET | `/public/invitations/:slug?g=<guestToken>` → public payload (no owner data) |
| GET | `/invitations/:id/analytics` |

## Guests / RSVP / Guestbook — `guestService`, `rsvpService`, `guestbookService`
| GET/POST | `/invitations/:id/guests` · PATCH/DELETE `/guests/:gid` |
| GET | `/invitations/:id/rsvps` · POST `/public/invitations/:slug/rsvp` `{ guestToken?, name, status, pax, note }` |
| GET | `/invitations/:id/guestbook` · POST `/public/invitations/:slug/guestbook` · PATCH `/guestbook/:eid` `{ hidden }` |
Public POSTs are rate-limited and spam-checked server-side.

## Checkout & Payment (DOKU QRIS) — `checkoutService`
| POST | `/checkout/quote` `{ invitationId, packageId, referralCode?, couponCode? }` → `Quote` (display only) |
| POST | `/orders` same body → `Order` (`kind: "new"`; server recomputes price; quote is not trusted; 422 if the template tier is above the package; cancels earlier pending orders) |
| PATCH | `/invitations/:id/setup` `{ packageCode?, templateId? }` → `Invitation` — unpaid only; free up/down change; 422 if template tier > package |
| POST | `/invitations/:id/upgrade/quote` `{ toPackageCode }` → `UpgradeQuote { fromPackageCode, toPackageCode, amount, newExpiresAt }` — paid only, higher tier only, amount = regular-price difference |
| POST | `/invitations/:id/upgrade` `{ toPackageCode }` → `Order` (`kind: "upgrade"`, `fromPackageCode`, no referral/coupon) |
| GET | `/orders` · `/orders/:id` |
| POST | `/orders/:id/payment` → `{ qrisString, expiresAt }` (DOKU) |
| GET | `/orders/:id/payment/status` → `pending\|paid\|expired\|failed` (poll) |
| POST | `/webhooks/doku` | **server-only**, signature-verified. The ONLY source of `paid`. |
Mock: "Simulasikan pembayaran berhasil/gagal/kedaluwarsa" buttons stand in for the webhook.

## Referral / Wallet / Withdrawals — `referralService`, `walletService`, `bankService`, `withdrawalService`
| GET | `/referral` → code, link, rate, stats · `/referral/history` |
| GET | `/wallet` → `{ available, pending, withdrawn }` · `/wallet/ledger` |
| GET/POST/DELETE | `/bank-accounts` |
| GET | `/withdrawals` · POST `/withdrawals` `{ amount, bankAccountId }` (min amount + balance checked server-side) |
Commission becomes `available` only after the hold period; self-referral is rejected server-side.

## Settings — `settingsService`
| GET/PATCH | `/me/profile` · GET `/me/sessions` · POST `/me/sessions/revoke-others` |
| GET | `/feature-flags` (public subset) |

## Admin — `adminService` (role `superadmin`, all under `/admin`)
Overview & analytics `GET /admin/overview?range=`, `/admin/analytics`.
Users `GET /admin/users`, `GET /admin/users/:id`, `POST /admin/users/:id/suspend|activate {reason}`,
`PATCH /admin/users/:id/commission {rate, reason}`.
Catalog `CRUD /admin/templates` (incl. `tier` minimum package), `/admin/categories`, `/admin/packages`.
Commerce `GET /admin/orders?kind=new|upgrade`, `/admin/payments`, `POST /admin/orders/:id/refund {reason}`.
Referral `GET /admin/referrals`, `/admin/commissions`, `PATCH /admin/withdrawals/:id {status, reason}`
(`pending → approved → processing → paid | rejected`).
Marketing `CRUD /admin/promotions`, `/admin/coupons`, `/admin/campaigns`.
Finance `GET /admin/finance`, `POST /admin/finance/profit-guard/simulate` (cost model is server-side).
System `GET /admin/audit-logs`, `/admin/support`, `CRUD /admin/content`, `GET/PATCH /admin/feature-flags/:key`,
`GET /admin/integrations`, `/admin/security`, `/admin/system-health`.

## Package access rules (server-enforced in production)
- Package P may use template T iff rank(P) ≥ rank(T.tier); basic < premium < exclusive.
- Entitlements gate editor sections: `video`, `story`, `gift`, plus `photoLimit`.
- Upgrade paid → `invitation.packageCode` = new tier immediately; `expiresAt` = `firstPaidAt` + new package months.

### Essential motion schema 6 (frontend demo)
Template manifest v6 adds typed `motionTracks` (see `features/studio/motion.ts` and `docs/template-system/v6/MOTION-STUDIO.md`). The published template version owns these tracks; invitation theme snapshots copy them and customer update must not modify them. Production server must independently validate the bounded shape, asset ownership and asset references, enforce tier and immutable version, and resolve authorized reusable master media. No arbitrary script or external motion asset URLs. No per-frame API calls.

### Cinematic Studio schema 6

The optional `cinema` block extends `motionTracks` for cinematic masters only. See [the editor contract and samples](../docs/template-system/v6/CINEMATIC-STUDIO.md). Keep legacy v6 without this block restricted to Essential. Validate exact nested fields, supported scene and family, references, track and particle counts, timing bounds, fonts, internal destinations and media ownership. No client-supplied JS, HTML, CSS or audio files in template archives. Enforce the tier limits in the server adapter independently of the inspector.

Copy versioned settings into the invitation theme from the authorized published master. Reject customer changes to `theme.cinema` and `theme.motionTracks`. Resolve cover-photo bindings from the authorized invitation content. Keep guest data and QR permissions outside the master. Ignore interactions whose destination is absent from the public projection. The standalone HTML is an authoring client with local drafts and ZIP interchange only. All server access and publication must still require authorization.
