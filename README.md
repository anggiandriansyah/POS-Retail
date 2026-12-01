# ALPHOS • Smart Retail Operating System (`v1.9.0`)
> **PT ALPHAGEN ECOSYSTEM**  
> *Sistem Kasir, Inventaris & Manajemen Retail Pintar Generasi 2.0 B2B Multi-Tenant Ecosystem*

[![Production Status](https://img.shields.io/badge/Production-Live%20v1.9.0-emerald.svg)](https://alphos-smartpos.vercel.app/)
[![DEV Status](https://img.shields.io/badge/DEV-Live%20v1.9.0-blue.svg)](https://alphos-smartpos-dev.vercel.app/)
[![License](https://img.shields.io/badge/License-Proprietary-purple.svg)](https://alphagen.co.id)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript%205-3178C6.svg)](https://www.typescriptlang.org/)
[![Framework](https://img.shields.io/badge/Framework-Next.js%2016-black.svg)](https://nextjs.org/)
[![Database](https://img.shields.io/badge/Database-Supabase%20Postgres-3ECF8E.svg)](https://supabase.com/)

---

## 🌐 Live Environments & Deployment Matrix

| Lingkungan | URL Akses | Branch | Versi Sistem | Status Basis Data (Supabase) |
|:---|:---|:---:|:---:|:---|
| **Production** | [https://alphos-smartpos.vercel.app/](https://alphos-smartpos.vercel.app/) | `main` | `v1.9.0` | `sbtzajhgchpcdscrwtha` (Singapore) |
| **Development (DEV)** | [https://alphos-smartpos-dev.vercel.app/](https://alphos-smartpos-dev.vercel.app/) | `develop` | `v1.9.0` | `tcbhaiyhtndnqgatysmh` (Singapore) |

---

## 📌 Ringkasan Rilis v1.9.0 (Sprint 10 — 8 Epik Retail Suite)
Rilis **`v1.9.0`** menghadirkan paket kapabilitas retail skala enterprise (*8 Epik Retail Suite*) beserta gate paket otomatis (`gen_alpha` / `gen_beta` / `gen_gamma` / `superadmin`):

1. **Package Feature Gate & PIN Otorisasi Owner 6 Digit (Epik 1):**
   * Pembatasan fitur otomatis berbasis paket toko (`src/utils/packageGate.ts`) serta pengaturan PIN Owner 6 digit (`store_settings.owner_pin`) untuk proteksi aksi sensitif.
2. **Hold / Open Bill & Split Payment (Epik 2):**
   * Kasir dapat menahan nota sementara (`held_bills`) ke daftar antrean dan memuat ulang ke keranjang, serta memproses pembayaran gabungan **Split Pay** (Tunai + QRIS/Transfer).
3. **Retur / Void Transaksi Ber-PIN & Pemulihan Stok (Epik 3):**
   * Modal retur transaksi (`ReturnModal.tsx` & `transaction_returns`) wajib validasi PIN Owner 6 digit sebelum mencatat refund dan mengembalikan stok produk secara otomatis.
4. **Varian Produk, Multi-Satuan & Harga Grosir Bertingkat (Epik 4):**
   * Dukungan varian produk (`variants`), konversi satuan ecer/pak/dus (`units`), dan tarif grosir otomatis berdasarkan kuantitas keranjang (`wholesale_tiers`).
5. **Manajemen Supplier, Purchase Order (PO) & HPP Otomatis (Epik 5):**
   * Pengelolaan data supplier (`suppliers`), pencatatan kulakan (`purchase_orders`), dan pembaruan stok + **Weighted Average Cost (HPP)** otomatis saat barang diterima.
6. **Generator & Cetak Stiker Label Harga / Barcode (Epik 6):**
   * Cetak grid label harga rak & stiker barcode SVG langsung dari Inventori (`BarcodeLabelModal.tsx`) dengan dukungan `@media print`.
7. **QRIS Dinamis Kasir via Midtrans Core API — Skema A / BYO Key (Epik 7):**
   * Toko Gen Gamma dapat mengisi kredensial Midtrans pribadi di Pengaturan Toko untuk menerbitkan QRIS dinamis sesuai nominal tagihan (`/api/pos/qris-dynamic` & `/api/pos/qris-status`).
8. **Biaya Operasional (Opex), Laba Rugi Bersih & Ringkasan Tutup Toko (Epik 8):**
   * Pencatatan Opex (`operational_expenses`), kalkulasi **Laba Kotor vs Laba Bersih**, serta salin ringkasan tutup toko siap kirim ke WhatsApp (`OpexProfitPanel.tsx`).

> 📘 **Dokumentasi Sprint 10:** [Backlog Sprint 10](docs/SPRINT_10_BACKLOG.md) • [Panduan Pengguna & Live Evidence (14 Screenshots)](docs/USER_MANUAL_SPRINT10_v1.9.0.md)

---

## 📌 Ringkasan Rilis v1.8.1 - Hotfix (Sprint 9)
Rilis hotfix **`v1.8.1`** menambal alur sinkronisasi pendaftaran paket Free dan proteksi pembayaran Midtrans pada Superadmin Hub:

1. **Proteksi Order Midtrans Belum Dibayar (`SuperadminHub.tsx`):**
   * Order `midtrans_snap` yang belum berstatus *settlement* kini tampil dengan label status **"Menunggu Pembayaran"** dan bukti **"Otomatis via Midtrans"**, serta tombol **`Setujui`** dikunci/disembunyikan agar tidak dapat disetujui manual sebelum dana masuk.
2. **Sinkronisasi Data Pendaftaran Supabase (`v2_0_6`):**
   * Superadmin Hub kini membaca tabel `subscription_registrations` langsung dari Supabase (tidak hanya `localStorage`) serta menyinkronkan aksi persetujuan/penolakan ke database.
3. **Pembuatan Akun Login Paket Free (`RegistrationModal.tsx`):**
   * Pendaftaran paket *Gen Alpha (Free)* kini otomatis memanggil `supabase.auth.signUp(...)` sehingga akun owner langsung dapat login di `/login`.

---

## 📌 Ringkasan Rilis v1.8.0 (Sprint 9)
Rilis **`v1.8.0`** menghadirkan kepatuhan hukum penuh (*Legal Compliance Shield*), onboarding toko baru, kustomisasi struk kasir berjenjang, serta modularisasi kode berstandar profesional:

1. **Mandatory Syarat & Ketentuan + Audit Trail Hukum (Epik 1 & 2):**
   * Kotak persetujuan S&K dan Kebijakan Privasi UU PDP No. 27/2022 wajib dicentang pada seluruh pintu registrasi (*Gen Alpha Free*, *Gen Beta*, *Gen Gamma*, serta tab *Sign Up* & *Claim Owner* di portal login).
   * Modal pembaca S&K interaktif (`TermsAndPrivacyModal.tsx`) dengan tombol persetujuan instan.
   * Audit trail permanen (`terms_accepted`, `terms_version`, `terms_accepted_at`) di Supabase (`v2_0_5_terms_and_conditions.sql`) beserta validasi RPC sisi server.

2. **Welcome Onboarding Guide Toko Baru (Epik 3):**
   * Checklist interaktif 3 langkah awal (*Atur Profil Toko, Tambah Produk Pertama, Uji Coba Kasir*) dengan progress bar untuk mempercepat adaptasi Owner baru.

3. **Logo Struk Kustom & Template Disclaimer Struk (Epik 4):**
   * Owner toko pada paket berbayar (*Gen Beta* & *Gen Gamma*) dapat mengunggah **Logo Struk Kustom** (maks. 2 MB, *auto-resize* otomatis ke ukuran ideal thermal `384 × 120 px`) dan memilih template catatan kaki/disclaimer struk.
   * Pada paket Free (*Gen Alpha*), fitur ganti logo struk **terkunci (`disabled`)** dan struk menampilkan identitas standar dengan watermark *"Powered by ALPHOS Smart POS"*.

4. **Codebase Modularization & Zero-Warning Quality Floor:**
   * Pemecahan `globals.css` ke 6 modul CSS per domain (`src/app/styles/`), pembersihan *dead code* legacy, serta `0 warnings, 0 errors` pada `oxlint` dan `tsc --noEmit`.

---

## 📜 Riwayat Rilis Lengkap (Semantic Versioning Track)

| Versi | Tag Git | Tanggal Rilis | Fokus Fitur & Deskripsi Perubahan |
|:---:|:---:|:---:|:---|
| **v1.9.0** | `v1.9.0` | 01 Des 2026 | **Sprint 10 — 8-Epik Retail Suite:** Package Feature Gate & Owner PIN 6 digit, Hold/Open Bill & Split Payment, Retur/Void ber-PIN & pemulihan stok, Varian/Multi-Satuan/Grosir Bertingkat, Supplier/PO Kulakan & HPP Rata-Rata Otomatis, Cetak Label Barcode, QRIS Dinamis Kasir (Midtrans Core API - Skema A), Opex & Laba Rugi Bersih (`v2_0_7`), serta User Manual Guide & 14 Live Evidence. |
| **v1.8.1 (Hotfix)** | `v1.8.1` | 01 Des 2026 | **Hotfix — Superadmin Midtrans Guard & Free Signup Auth Sync:** Mengunci tombol Setujui pada order Midtrans yang belum *settlement*, sinkronisasi tabel `subscription_registrations` dari Supabase (`v2_0_6`), serta pembuatan akun Supabase Auth otomatis pada pendaftaran paket Free (`gen_alpha`). |
| **v1.8.0** | `v1.8.0` | 01 Des 2026 | **Sprint 9 — Legal Compliance, Onboarding & Receipt Branding:** Mandatory S&K di semua alur registrasi, Audit Trail DB `v2_0_5`, Welcome Onboarding Guide, Template Disclaimer & Custom Logo Struk (terkunci untuk Free), modularisasi CSS/komponen, serta Draft UI Software Updates. |
| **v1.7.0** | `v1.7.0` | 29 Nov 2026 | **Sprint 8 — Single Device Policy, Midtrans White-Label & Mobile UX:** Single Device Session Policy terpusat di Supabase, Inactivity Timeout 30 menit, Heartbeat 2 menit, integrasi Midtrans Snap white-label, mobile safe area polish, isolasi fitur email. |
| **v1.6.0** | `v1.6.0` | 28 Nov 2026 | **Sprint 7 — B2B Subscriptions & Superadmin Hub:** 3 tier paket langganan merchant, verifikasi bukti bayar QRIS, ATM POS simulator, comparison matrix, native Supabase superadmin seeding. |
| **v1.5.1 (Hotfix)** | `v1.5.1` | 26 Nov 2026 | **Sprint 6 — Hotfix & Subscription Research:** Perbaikan Google Auth session sync, PRD model bisnis langganan 3 tiers, pembersihan layout footer. |
| **v1.5.0** | `v1.5.0` | 25 Nov 2026 | **Sprint 5 — B2B Multi-Tenant Ecosystem:** Command Center Monitoring dashboard, landing page SaaS, pemutakhiran arsitektur multi-toko. |
| **v1.4.0** | `v1.4.0` | 24 Nov 2026 | **Sprint 4 — Mobile Android & Shared Core Monorepo:** Aplikasi React Native Expo (`mobile/`), Shared Core TypeScript bebas DOM, Quality Gates M1-M6, 5 berkas PDF resmi rilis. |
| **v1.3.0** | `v1.3.0` | 24 Nov 2026 | **Sprint 3 — Pengaturan Toko, Diskon & Pajak:** Store settings dinamis, diskon per item & per struk (Rp/%), opsi pajak PPN, ekspor transaksi ke CSV. |
| **v1.2.0** | `v1.2.0` | 24 Nov 2026 | **Sprint 2 — Migrasi Next.js 16 & Shift Kasir:** Migrasi ke Next.js 16 App Router, TypeScript murni, manajemen shift kasir, petty cash laci, bilingual ID/EN. |
| **v1.1.0** | `v1.1.0` | 24 Nov 2026 | **Sprint 2 — Multi-Role & Strict RLS:** Pemisahan hak akses Owner dan Kasir, RPC `process_sale`, `close_shift`, serta digital receipt via invoice URL. |
| **v1.0.1 (Hotfix)** | `v1.0.1` | 23 Nov 2026 | **Hotfix — Stabilitas Kasir:** Perbaikan validasi barcode scanner kamera dan kalkulasi kembalian tunai. |
| **v1.0.0** | `v1.0.0` | 23 Nov 2026 | **Sprint 1 — Core POS Retail Foundation:** Scan barcode produk, keranjang belanja, integrasi Supabase awal, dan cetak struk. |

---

## 🛠️ Tumpukan Teknologi (Tech Stack)

* **Frontend:** [Next.js 16 (Turbopack)](https://nextjs.org/) + [React 19](https://react.dev/) + [TypeScript 5](https://www.typescriptlang.org/)
* **Styling & UI:** Tailwind CSS + Vanilla CSS Variables (Hallmark Design Floor compliant, antislop)
* **Backend & Database:** [Supabase](https://supabase.com/) (PostgreSQL 15, Auth, Row Level Security, RPC Security Definer)
* **Payment Gateway:** [Midtrans](https://midtrans.com/) (Snap API, QRIS Dinamis, Virtual Account)
* **Mobile App:** [React Native](https://reactnative.dev/) / [Expo SDK 52](https://expo.dev/) (di direktori `mobile/`)
* **Pengujian:** Node.js Native Test Runner (`node --test`), 28/28 Suites Passed
* **Hosting & CI/CD:** [Vercel](https://vercel.com/) (Edge Network & Serverless Functions)

---

*© 2026 PT AlphaGen Ecosystem. All Rights Reserved.*
