# RyneInvite · Frontend lima paket

Acuan aktif ada di [roadmap](../plan/plan.md) dan [panduan implementasi](../docs/template-system/README.md). Bagian lama di bawah disimpan sebagai referensi historis.

- PackagePlan memakai essential, alive, story, beyond dan infinity. Harga peluncuran, reguler, akhir kampanye, kuota dan revisi disimpan bersama pesanan. Kuota QR pembelian baru mengikuti urutan 0, 0, 100, 300 dan 600. HPP masih berupa simulasi. Tidak ada biaya layanan. Naik paket membayar selisih reguler.
- Pembayaran membuka publikasi. firstPublishedAt menandai awal 180 hari dan expiresAt tidak berubah saat publikasi ulang, upgrade maupun pembelian kuota. Draft belum memiliki kebijakan retensi final.
- Satu transaksi tambahan pada Story ke atas memberi 100 QR seharga Rp15.000. Penerbitan menghabiskan satu kuota per token. RSVP, kunjungan dan jumlah anggota keluarga dipisahkan. Semua paket memperoleh arsip ringkas.
- Versi demo v4 tidak memigrasikan data browser v3. QRIS, konfigurasi, publikasi, referral, check-in dan penjualan adalah simulasi. Belum ada endpoint produksi.

## Serah terima v5

Frontend memiliki lima master awal, adegan Story/Beyond yang mengikuti gulir (tanpa salinan badan undangan), mode baca, QR cepat bagi tamu valid di paket berhak, peta Little World dengan avatar/kamera serta Studio Asset Pack v5. Panduan dan contoh ada di [Studio v5](../docs/template-system/v5/Panduan-Studio-v5.md). Integrasi berikutnya memakai adapter layanan yang ada. Status ini tidak menyatakan siap jual: data masih lokal, autentikasi dan checkout simulasi, integrasi server, pengujian perangkat nyata dan seluruh gate produksi belum selesai.

## Siap untuk integrasi frontend

Editor, pratinjau, Studio dan halaman tamu berbagi aturan tampilan. [Kontrak layanan](API_CONTRACT.md) mencatat pemisahan data draf, hasil terbit dan akses personal. Pengujian [invitation.spec.ts](../tests/e2e/invitation.spec.ts) meliputi ganti desain, penyimpanan gagal, kunjungan berulang, tampilan saat game gagal dimuat, kontrol gerak, mode tablet dan pengaturan Studio.

## Alur penjualan di browser

- Beranda, harga dan katalog menyediakan demo sebelum login. Lima desain baru ada di [panduan koleksi](../docs/template-system/README.md). Formulir percobaan memakai data contoh. Pada desain Studio dengan sampul tetap, kolom foto tidak muncul.
- Nama, tanggal, desain dan acara mengikuti proses masuk. Draf sementara dipisahkan per akun dan pilihan awal di tab yang sama. Menyimpan atau membuka editor membuat draf. Ringkasan menunjukkan tindakan berikutnya.
- Pemeriksaan responsif ada di tests/e2e/sales.spec.ts. Uji juga kegagalan pembayaran, akses lewat URL sukses saat pesanan masih tertunda, kupon pelanggan baru, dan publikasi draf belum lengkap.
- Superadmin menampilkan hitungan tindakan lokal sepanjang waktu. Muat ulang dapat menambah jumlah kunjungan. Angka ini tidak mengukur pengguna unik, konversi lintas perangkat atau laba aktual. Belum ada analitik produksi, testimoni pelanggan terverifikasi, pembayaran nyata atau pembagian tautan lintas perangkat.

---

## Referensi historis sebelum lima paket

# RyneInvite — Implementation Status

Legend: ✅ implemented (UI + mock logic) · 🟡 MOCKED (simulated, not real) · 🔸 reduced depth · ⏳ deferred · 🔒 production-dependent

Scope chosen by the owner: **all modules, with less depth per module**, pure frontend fixtures.

## Foundation
- ✅ Typed domain model, central config, mock store/engine, swappable service adapters
- ✅ Route-level code splitting (every page `React.lazy`), TanStack Query (dedupe, staleTime, no focus refetch, no retry on 4xx/429)
- ✅ Design system: Playfair Display / DM Sans / JetBrains Mono, ivory–charcoal–olive–sand tokens, light/dark (workspace)
- ✅ Bahasa Indonesia copy, IDR + WIB formatting, demo-mode banners on workspace & checkout

## Public
- ✅ Home, template catalog (search, category, style, colour, sort, pagination), template detail, live preview, categories
- ✅ Pricing (regular price only), features, how it works, refer & earn, FAQ, help, contact, about
- 🔸 Terms / privacy / refund policy — Bahasa Indonesia **drafts with draft notices**; need legal review
- ✅ Public invitation `/u/:slug?to=&g=` — cover with guest name, sections, countdown, map link, music toggle, RSVP, guestbook

## Auth
- 🟡 Email OTP (any email, code `123456`), Google button (mock), verify-email, callback, logout confirm
- 🔒 Better Auth, Google OAuth, transactional OTP email, httpOnly sessions

## Customer workspace `/app`
- ✅ Dashboard, invitation list/detail, create wizard (category → template → details → venue → preview → package)
- ✅ Schema-driven editor: 17 sections, live preview (mobile/tablet/desktop), undo/redo, save state, section order & visibility
- 🔸 Autosave conflict handling (version field only), media is URL + local preview (🟡 no upload)
- ✅ Publish / unpublish with confirmation and paid-order gate; slug availability check
- ✅ Guests (add/edit/delete/search, personal links), RSVP list + stats, guestbook moderation, analytics (demo numbers)
- 🔸 Guest import (feature-flagged off; UI placeholder)
- ✅ Orders, referral (code/link copy, history), wallet, bank accounts, withdrawal request with validation
- ✅ Settings (profile, security sessions, bank), help/support ticket form (🟡 not sent)

## Checkout / payment
- ✅ Quote with referral & coupon codes (`RYNE-SITI`, `WEDDING10`), server-style recompute on order creation
- 🟡 QRIS placeholder + countdown + "simulate paid / failed / expired"; result pages
- 🔒 DOKU QRIS generation, signature-verified webhook, reconciliation

## Superadmin `/admin`
- ✅ Overview (KPIs, chart, recent activity), users (detail, suspend/activate, commission rate change with reason)
- ✅ Invitations, templates (list/edit/new), categories, packages (edit limits/prices), orders, payments
- ✅ Referrals, commissions, withdrawals (status pipeline with confirmation)
- ✅ Marketing: promotions, coupons (create/edit), campaigns
- ✅ Finance + **Profit Guard** simulator (warns below margin floor)
- 🔸 Analytics, content, support, audit log, settings, feature flags (toggle), integrations, security, system health — reduced depth, demo data
- 🔒 All admin enforcement, audit persistence, real metrics

## Package-first flow & tiered templates (phase 1 of plan)
- ✅ Minimum-tier label on every template (catalog card, detail, preview, wizard, editor, admin)
- ✅ Wizard order: Paket → Jenis acara → Template (available + locked with "Naik ke …") → Info dasar → Lokasi → Pratinjau → Checkout
- ✅ Catalog tier filter; "Gunakan template ini" preselects template + minimum package, starting at Info dasar (query preserved through login)
- ✅ Checkout without package picker; "Ganti paket" dialog (free up/down before payment, downgrade blocked when template is above tier)
- 🟡 Paid upgrade = regular-price difference via mock QRIS; unlocks templates/features immediately; period anchored to first payment
- ✅ Editor: "Ganti template" panel with locked templates, lock marks on Kisah / Amplop digital / video, photo limit notice
- ✅ Admin: minimum-package field + column + filter on templates; orders show/filter Pesanan baru vs Upgrade
- ⏳ Phase 2: detailed package comparison page, upgrade-only coupons, "naik paket" reminder near expiry
- ⏳ Phase 3: renewals & custom packages, upgrade conversion reports, backend-enforced pricing/access

## Known limitations
- Data persists in localStorage per browser; nothing is shared between users/devices.
- Analytics and finance figures are illustrative fixtures.
- No real emails, WhatsApp sends, uploads or payments occur anywhere.
- Automated test suite not included in this phase (verified via typecheck, production build and browser walkthrough).
