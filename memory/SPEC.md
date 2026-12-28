# RyneInvite · Frontend lima paket

Acuan aktif ada di [roadmap](../plan/plan.md) dan [panduan implementasi](../docs/template-system/README.md). Bagian lama di bawah disimpan sebagai referensi historis.

- PackagePlan memakai essential, alive, story, beyond dan infinity. Harga peluncuran, reguler, akhir kampanye, kuota dan revisi disimpan bersama pesanan. Angka kuota menengah dan HPP masih simulasi. Tidak ada biaya layanan. Naik paket membayar selisih reguler.
- Pembayaran membuka publikasi. firstPublishedAt menandai awal 180 hari dan expiresAt tidak berubah saat publikasi ulang, upgrade maupun pembelian kuota. Draft belum memiliki kebijakan retensi final.
- Satu transaksi tambahan pada Alive ke atas memberi 100 QR seharga Rp15.000. Penerbitan menghabiskan satu kuota per token. RSVP, kunjungan dan jumlah anggota keluarga dipisahkan. Semua paket memperoleh arsip ringkas.
- Versi demo v4 tidak memigrasikan data browser v3. QRIS, konfigurasi, publikasi, referral, check-in dan penjualan adalah simulasi. Belum ada endpoint produksi.

## Alur demo publik

Dari katalog atau beranda, pembeli bisa mencoba desain sebelum masuk. Pertahankan kategori pada halaman detail, pratinjau dan wizard. Percobaan tidak mengubah produk maupun undangan pelanggan lain. Simpan setelah masuk dan periksa kelengkapan ketika terbit. Harga, kuota dan periode tetap mengikuti roadmap. Lihat [alur yang sudah tersedia](../frontend/IMPLEMENTATION_STATUS.md).

---

## Referensi historis sebelum lima paket

# RyneInvite — Living Spec

Bahasa Indonesia self-service digital invitation SaaS (PT RYNEPROJECT CREATIVE LABS). **Frontend-only phase**:
all data via typed mock adapters in `frontend/src/services/` (localStorage persistence). No backend features are used;
FastAPI backend is untouched. Future target: Rust + Cloudflare Workers/D1/R2, Better Auth, Google OAuth, DOKU QRIS.

Docs: `frontend/README.md`, `frontend/API_CONTRACT.md`, `frontend/IMPLEMENTATION_STATUS.md`, `frontend/PERFORMANCE_BUDGET.md`.

## Roles & login (MOCK)
- customer, superadmin. `/login`: any email + OTP `123456`; demo buttons for each role. See `memory/test_credentials.md`.
- `/app/*` requires a session; `/admin/*` requires `superadmin`.

## Data model (src/types/index.ts)
User, Session, Category, Template, Package, Invitation (content: schema-driven sections, status draft/published/expired),
Guest (personal token), Rsvp, GuestbookEntry, Order (+ Quote, payment status), Referral/Commission, WalletLedger,
BankAccount (Order.kind new|upgrade, Order.fromPackageCode), Withdrawal (pending→approved→processing→paid|rejected), Promotion, Coupon, Campaign, AuditLog, FeatureFlag, SupportTicket.

## Package tiers (features/packages/tiers.ts)
- Every template has a minimum tier (`Template.tier`): basic < premium < exclusive. Package P may use templates with tier ≤ P.
- Seed split: 16 templates (Basic 6 · Premium 5 · Exclusive 5); Pernikahan has 11 (4/4/3).
- Before payment: package changes up/down are free (`invitationService.updateDraftSetup`); downgrade blocked if the template is above the new tier.
- After payment: upgrade only, paying the regular-price difference (`checkoutService.upgradeQuote/createUpgradeOrder`, Order.kind="upgrade", no referral/coupon). Active period = first payment date (`Invitation.firstPaidAt`) + new package months. No downgrade/refund.
- Legacy: an invitation keeps a template above its package (e.g. inv-004 Basic + Blossom Premium) but cannot switch to other locked templates.
- Editor gating: story & gift sections need Premium+, video field needs Premium+, gallery limited by photoLimit; "Ganti template" panel shows locked templates with upgrade CTA.

## Key flows
1. Wizard `/app/invitations/new`: Paket → Jenis acara → Template (available + locked "Naik ke X" which switches the wizard package) → Info dasar → Lokasi → Pratinjau → `/checkout?invitation=id` (no package picker; "Ganti paket" dialog) → QRIS mock → simulate paid → publish.
1b. Catalog "Gunakan template ini" → `/app/invitations/new?template=slug` → (login keeps the query) → wizard at Info dasar with package = template minimum tier.
1c. Upgrade: "Naik paket" on invitation overview / editor toolbar / orders page → dialog shows difference → QRIS mock → editor unlocks new tier.
2. Editor `/app/invitations/:id/editor` — schema sections, live preview, undo/redo (batched per field), save.
3. Public invitation `/u/:slug?to=Name&g=token` → open → RSVP + guestbook.
4. Referral `/app/referral`, wallet, withdrawal request (min amount validation).
5. Admin: users (commission rate change with reason), withdrawals pipeline, Profit Guard, coupons, packages, feature flags.

## Pricing
Basic Rp100.000 (3 bln), Premium Rp150.000 (6 bln), Exclusive Rp250.000 (12 bln). Referral price never shown publicly.
