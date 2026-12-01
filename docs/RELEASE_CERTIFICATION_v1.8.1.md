# 📜 SERTIFIKASI RILIS HOTFIX — ALPHOS SMART RETAIL OS `v1.8.1`
### PT AlphaGen Ecosystem • Official Production Hotfix Release

> **Versi Rilis:** `v1.8.1` (SemVer Verified: Patch Hotfix dari `v1.8.0`)  
> **Tanggal Rilis:** 1 Desember 2026  
> **Penanggung Jawab:** Anggi Andriansyah (Mas Gege) — Product Owner & Team Leader  
> **Status:** **APPROVED FOR PRODUCTION**

---

## 1. Ringkasan Perbaikan Hotfix
1. **Proteksi Order Midtrans Belum Dibayar (`SuperadminHub.tsx`):**
   - Baris `midtrans_snap` dengan `!is_verified` kini berstatus **"Menunggu Pembayaran"** dan tombol **`[ ✓ Setujui ]`** disembunyikan agar tidak bisa di-approve sebelum *settlement* resmi dari Midtrans.
2. **Sinkronisasi Lintas Perangkat (`SuperadminHub.tsx` & `v2_0_6`):**
   - Superadmin Hub kini mengambil data `subscription_registrations` langsung dari Supabase (digabung dengan cache lokal) serta menyinkronkan status Approve/Reject ke Supabase.
3. **Pembuatan Akun Login Paket Free (`RegistrationModal.tsx`):**
   - Pendaftaran paket *Gen Alpha (Free)* kini otomatis memanggil `supabase.auth.signUp(...)` sehingga akun langsung aktif untuk login di `/login`.

## 2. Verifikasi Kualitas
- `npm run lint` (`oxlint`): **PASS** (0 warnings, 0 errors)
- `npm run typecheck` (`tsc --noEmit`): **PASS** (0 errors)
- `npm test`: **PASS** (28/28 passed)
- `node --test tests/e2e/epik5_mobile_ux.test.mjs`: **PASS** (9/9 passed)
- `npm run build`: **PASS** (Next.js 16.4.6 Turbopack, 8 routes)
- Migrasi SQL `v2_0_6_superadmin_registrations_sync.sql`: Diterapkan di **Supabase DEV** & **Supabase PROD**.
