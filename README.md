# ALPHOS • Smart Retail Operating System (`v1.10.1`)
> **PT ALPHAGEN ECOSYSTEM**  
> *Sistem Kasir, Inventaris & Manajemen Retail Pintar Generasi 2.0 B2B Multi-Tenant Ecosystem*

[![Production Status](https://img.shields.io/badge/Production-Live%20v1.10.1-emerald.svg)](https://alphos-smartpos.vercel.app/)
[![DEV Status](https://img.shields.io/badge/DEV-Live%20v1.10.1-blue.svg)](https://alphos-smartpos-dev.vercel.app/)
[![License](https://img.shields.io/badge/License-Proprietary-purple.svg)](https://alphagen.co.id)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript%205-3178C6.svg)](https://www.typescriptlang.org/)
[![Framework](https://img.shields.io/badge/Framework-Next.js%2016-black.svg)](https://nextjs.org/)
[![Database](https://img.shields.io/badge/Database-Supabase%20Postgres-3ECF8E.svg)](https://supabase.com/)

---

## 🌐 Live Environments & Deployment Matrix

| Lingkungan | URL Akses | Branch | Versi Sistem | Status Basis Data (Supabase) |
|:---|:---|:---:|:---:|:---|
| **Production** | [https://alphos-smartpos.vercel.app/](https://alphos-smartpos.vercel.app/) | `main` | `v1.10.1` | `sbtzajhgchpcdscrwtha` (Singapore) |
| **Development (DEV)** | [https://alphos-smartpos-dev.vercel.app/](https://alphos-smartpos-dev.vercel.app/) | `develop` | `v1.10.1` | `tcbhaiyhtndnqgatysmh` (Singapore) |

---

## 📌 Ringkasan Rilis v1.10.1 - Hotfix (Sprint 11)
Rilis hotfix **`v1.10.1`** menyempurnakan tampilan Splash Screen pada iOS Safari serta pembaruan aset ikon aplikasi Mobile:

1. **Perbaikan Presisi Splash Screen di iOS Safari / WebKit (`overlays.css`):**
   * Mengganti tata letak `.alphos-splash-stage` ke `display: flex` serta menetapkan ukuran eksplisit (`112px × 112px`) dan `transform-origin: center center` pada `.alphos-splash-frame` & `.alphos-splash-mark` agar monogram **`A`** tampil tepat di tengah siku *viewfinder* pada iPhone Safari.
2. **Pembaruan Ikon Aplikasi Mobile (`mobile/assets/` & `mobile/app.json`):**
   * Memperbarui `icon.png`, `adaptive-icon.png`, dan `splash-icon.png` (`1024×1024 px`) menjadi **background putih (`#FFFFFF`)** dengan **monogram `A` hijau resmi ALPHOS (`#059669`)**.

> 📘 **Dokumentasi Sprint 11:** [Backlog Sprint 11](docs/SPRINT_11_BACKLOG.md) • [Panduan Pengguna Sprint 11](docs/USER_MANUAL_SPRINT11_v1.10.0.md)

---

## 📜 Riwayat Rilis Lengkap (Semantic Versioning Track)

| Versi | Tag Git | Tanggal Rilis | Fokus Fitur & Deskripsi Perubahan |
|:---:|:---:|:---:|:---|
| **v1.10.1 (Hotfix)** | `v1.10.1` | 02 Des 2026 | **Hotfix — iOS Safari Splash Centering & Mobile White/Green Icon:** Perbaikan presisi posisi tengah siku *viewfinder* & monogram `A` di iOS Safari (`overlays.css`), serta pembaruan ikon aplikasi Mobile (`icon.png`, `adaptive-icon.png`, `splash-icon.png`) menjadi background putih (`#FFFFFF`) dengan monogram `A` hijau (`#059669`). |
| **v1.10.0** | `v1.10.0` | 02 Des 2026 | **Sprint 11 — Enterprise CRM, Splash & Multi-Branch:** Signature Splash Screen Logo `A` (Barcode Laser Reveal) Web/WebView & Mobile (`SafeArea`), Auto-Theme Light/Dark mengikuti OS perangkat, CRM Member & Poin Loyalti *(strictly lunas, tanpa kasbon)*, Promo/Bundling/Kode Voucher, Multi-Outlet & Transfer Stok Antar Cabang (`v2_0_8`), Audit Log Aktivitas, serta User Manual Sprint 11. |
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
