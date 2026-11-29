# PT ALPHAGEN ECOSYSTEM
# SERTIFIKASI RILIS RESMI & DOKUMEN VERSIONING v1.7.0 (PRODUCTION)

**Nomor Sertifikat:** CERT-REL-20261129-ALPHOS-170  
**Tanggal Rilis:** 29 November 2026  
**Status Rilis:** 100% PRODUCTION READY & LIVE  
**Disahkan Oleh:** Anggi Andriansyah (Product Owner & Team Leader PT AlphaGen Ecosystem)  

---

## 1. DESKRIPSI RILIS v1.7.0 (SPRINT 8)
Rilis **ALPHOS Smart POS v1.7.0** merupakan rilis resmi Sprint 8 yang menghadirkan penguatan arsitektur keamanan tingkat ritel (Single Device Policy & Inactivity Timeout), integrasi Payment Gateway resmi Midtrans (White-Label QRIS Dinamis & Virtual Account), pengerasan layout antarmuka mobile multi-viewport, serta isolasi keamanan fitur email transaksional.

### Fitur Utama Sprint 8:
1. **Single Device Policy & Centralized Session Guard (Epik 4):**
   - Validasi sesi perangkat terpusat di Supabase (`profiles.active_device_id`, `last_heartbeat_at`).
   - Mencegah login ganda pada akun yang sama di perangkat berbeda secara real-time.
   - Penolakan akses lintas perangkat menggunakan red alert standar:  
     `Akun sedang aktif digunakan di perangkat lain. Silakan keluar dari perangkat tersebut terlebih dahulu atau hubungi Owner.`
2. **Inactivity Timeout 30 Menit & Periodic Heartbeat:**
   - Deteksi keheningan aktivitas klien (mouse, sentuhan, ketukan, scroll) selama 30 menit.
   - Pelepasan sesi otomatis ke database Supabase dan pengembalian ke halaman login:  
     `Sesi Anda telah berakhir. Silakan login kembali.`
   - Detak jantung (*heartbeat*) berkala 2 menit dengan penanganan otomatis sesi kedaluwarsa (*stale session recovery*).
   - Fungsi khusus Owner/Superadmin untuk mereset sesi kasir (`owner_reset_device_session`).
3. **Midtrans Payment Gateway White-Label Integration (Epik 3):**
   - Integrasi seamless Midtrans Snap untuk pembayaran langganan *Gen Beta* (Rp 20.000) dan *Gen Gamma* (Rp 30.000).
   - Penghilangan seluruh teks vendor eksternal (*white-label*) menjadi: *Pembayaran Otomatis Online*.
   - Penyediaan akun Owner secara instan di Supabase Auth saat checkout berhasil.
   - Penanganan collision antarmuka tombol mengambang WhatsApp dan backdrop modal.
4. **Mobile UX Polish & Universal Safe Area Hardening (Epik 5):**
   - Penataan ulang responsive split layout login pada viewport tablet dan smartphone.
   - Pencegahan pemotongan teks (*zero viewport clipping*) dan kepatuhan kontras WCAG AA.
5. **Isolasi Keamanan Email Transaksional:**
   - Fitur email transaksional dilindungi penuh di balik feature flag development, memastikan tidak ada fallback email pribadi yang terbawa ke lingkungan production.

---

## 2. LINEAGE VERSIONING (v1.0.0 s/d v1.7.0)
Semua versi telah diverifikasi dan disinkronkan ke remote repository GitHub `anggiandriansyah/POS-Retail`:
* `v1.0.0` — Core POS Retail, Barcode Scanner, & Digital Receipt
* `v1.0.1` — Hotfix scanner validation & cash change calculation
* `v1.1.0` — Multi-Role (Owner/Kasir), Strict RLS, Petty Cash, Public Receipt RPC
* `v1.2.0` — Next.js 16 App Router + TypeScript Migration, Bilingual ID/EN, Dark/Light Swipe
* `v1.3.0` — Dynamic Store Settings, Discounts/Tax, CSV Export, Dual-Role Compatibility
* `v1.4.0` — Android Mobile Expo Monorepo, Shared Core, Quality Gates M1-M6, 5 PDFs
* `v1.5.0` — Generation 2.0 B2B Multi-Tenant Ecosystem, Command Center Monitoring
* `v1.5.1` — Hotfix Google Auth session synchronization & Subscriptions Research PRD
* `v1.6.0` — Official Production Release: B2B Subscriptions, Superadmin Hub, ATM POS Simulator
* `v1.7.0` — Sprint 8 Production Release: Single Device Policy, Midtrans White-Label, Mobile UX Hardening

---

## 3. HASIL VERIFIKASI PENGUJIAN & DEPLOYMENT
* **Otomasi Unit & Integrasi:** 28/28 Tests PASS (100% Green, 0 failed, 0 flaky)
* **Build Next.js Turbopack:** 0 errors, 0 warnings (Optimized dynamic server-rendered + static pre-rendered routes)
* **Database Supabase Production (`sbtzajhgchpcdscrwtha`):**
  - Migrasi `v2_0_4_single_device_session.sql` dieksekusi sukses tanpa error.
  - RPC `claim_device_session`, `release_device_session`, `heartbeat_device_session`, dan `owner_reset_device_session` aktif dan ter-grant ke `authenticated`.
* **Live Production URL:** [https://alphos-smartpos.vercel.app](https://alphos-smartpos.vercel.app) (HTTP 200 OK)
* **Live Development URL:** [https://alphos-smartpos-dev.vercel.app](https://alphos-smartpos-dev.vercel.app) (HTTP 200 OK)
* **Git Commit Production:** `f6f8212` (Branch `main`, Tag `v1.7.0`)

---
*Diterbitkan secara resmi oleh Tim Rilis PT AlphaGen Ecosystem pada 29 November 2026.*
