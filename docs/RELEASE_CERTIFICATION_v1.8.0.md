# 📜 SERTIFIKASI RILIS PRODUKSI — ALPHOS SMART RETAIL OS `v1.8.0`
### PT AlphaGen Ecosystem • Sprint 9 Official Production Release

> **Versi Rilis:** `v1.8.0` (SemVer Verified: Minor Feature Upgrade dari `v1.7.0`)  
> **Tanggal Rilis:** 1 Desember 2026  
> **Penanggung Jawab:** Anggi Andriansyah (Mas Gege) — Product Owner & Team Leader  
> **Status:** **APPROVED FOR PRODUCTION**

---

## 1. Ringkasan Eksekutif
Rilis **ALPHOS Smart Retail OS v1.8.0** menutup **Sprint 9** dengan fokus pada perlindungan hukum (*Legal Compliance Shield*), peningkatan adopsi pengguna baru (*Time-to-Value*), kustomisasi branding struk berjenjang, serta perapihan arsitektur codebase berstandar profesional.

## 2. Daftar Fitur & Perubahan Terverifikasi
1. **Mandatory Syarat & Ketentuan + Modal Pembaca (`TermsAndPrivacyModal.tsx`):**
   - Berlaku menyeluruh pada paket *Gen Alpha* (Gratis), *Gen Beta*, *Gen Gamma*, serta tab *Sign Up* & *Claim Owner* di portal login.
2. **Database Audit Trail `v2_0_5_terms_and_conditions.sql`:**
   - Kolom `terms_accepted`, `terms_version`, `terms_accepted_at` pada `profiles` dan `subscription_registrations`, serta kolom `receipt_logo_url` pada `store_settings`.
   - RPC `submit_subscription_registration` memblokir pendaftaran bila `p_terms_accepted` tidak bernilai `true`.
3. **Welcome Onboarding Guide (`OnboardingGuide.tsx`):**
   - Checklist 3 langkah awal toko (*Atur Toko, Tambah Produk, Uji Kasir*) untuk akun Owner baru.
4. **Custom Logo Struk (Terkunci untuk Paket Free) & Disclaimer Struk:**
   - Upload logo maksimal **2 MB** dengan *auto-resize* otomatis ke **384 × 120 px** untuk printer thermal 58mm/80mm (aktif di *Gen Beta / Gen Gamma / Superadmin*, terkunci di *Gen Alpha Free*).
   - Template cepat catatan kaki/disclaimer struk ritel.
5. **Modularisasi Codebase:**
   - Pemisahan stylesheet ke `src/app/styles/`, ekstraksi sub-komponen `LandingPage` & `VisualAnalytics`, serta `0 warnings` di `oxlint`.

## 3. Verifikasi Kualitas (Quality Gates)
- `npm run lint` (`oxlint`): **PASS** (0 warnings, 0 errors)
- `npm run typecheck` (`tsc --noEmit`): **PASS** (0 errors)
- `npm test`: **PASS** (28/28 passed)
- `node --test tests/e2e/epik5_mobile_ux.test.mjs`: **PASS** (9/9 passed)
- `npm run build`: **PASS** (Next.js 16.4.6 Turbopack, 8 routes)
- Migrasi SQL `v2_0_5_terms_and_conditions.sql`: Diterapkan di **Supabase DEV (`tcbhaiyhtndnqgatysmh`)** dan **Supabase PROD (`sbtzajhgchpcdscrwtha`)**.
