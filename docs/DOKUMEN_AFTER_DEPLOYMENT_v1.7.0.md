# PT ALPHAGEN ECOSYSTEM
# DOKUMEN AFTER DEPLOYMENT SPRINT 8 (v1.7.0)

**Tanggal:** 29 November 2026  
**Aplikasi:** ALPHOS (Smart Retail OS)  
**Versi Rilis:** v1.7.0 (Production & Development)  
**Disahkan Oleh:** Anggi Andriansyah (Product Owner PT AlphaGen Ecosystem)  

---

## 1. STATUS INFRASTRUKTUR & ENVIRONMENT

| Komponen | Status | Keterangan & URL |
| :--- | :---: | :--- |
| **Vercel Production** | **LIVE (200 OK)** | `https://alphos-smartpos.vercel.app` (Branch `main`, Commit `7acdd6d`) |
| **Vercel Development** | **LIVE (200 OK)** | `https://alphos-smartpos-dev.vercel.app` (Branch `develop`) |
| **Supabase Production** | **ACTIVE** | Project `sbtzajhgchpcdscrwtha` (Migration v2.0.4 applied) |
| **Supabase Development** | **ACTIVE** | Project `tcbhaiyhtndnqgatysmh` (Migration v2.0.4 applied) |
| **Midtrans Production** | **LIVE (REAL MONEY)** | Gateway `app.midtrans.com` (`Mid-server-MQ35...` & `Mid-client-KGeQ...`) |
| **Midtrans Development** | **SANDBOX (TEST)** | Gateway `app.sandbox.midtrans.com` (`SB-Mid-...` simulator aman) |
| **GitHub Repository** | **SYNCED & RELEASED** | `anggiandriansyah/POS-Retail` ([Release v1.7.0](https://github.com/anggiandriansyah/POS-Retail/releases/tag/v1.7.0)) |

---

## 2. CHECKLIST VERIFIKASI SPRINT 8

- [x] **Single Device Policy:** Login akun yang sama di Device B tertahan saat Device A aktif.
- [x] **Inactivity Timeout (30 Menit):** Pemantau interaksi otomatis melepas sesi dan mengembalikan ke login form.
- [x] **Heartbeat Berkala (2 Menit):** Detak aktivitas berkala menjaga sesi tetap sinkron dengan Supabase.
- [x] **Midtrans Production Gateway (Live Uang Asli):**
  - Host live: `https://app.midtrans.com/snap/v4/redirection/...`
  - Notification Callback URL: `https://alphos-smartpos.vercel.app/api/payment/midtrans/callback`
  - Finish Redirect URL: `https://alphos-smartpos.vercel.app/verify-account`
- [x] **Midtrans Sandbox Isolation (Dev):** Lingkungan dev tetap memakai Sandbox simulator gratis tanpa memotong saldo asli.
- [x] **Midtrans White-Label Checkout:** Teks vendor eksternal dihilangkan, digantikan dengan label aman terverifikasi Bank Indonesia.
- [x] **Staff & Owner Isolation:** Kasir hanya dapat dikelola oleh Owner terdaftar; Superadmin bertindak sebagai operator global.
- [x] **Email Protection:** Fitur email transaksional diisolasi di lingkungan dev; tidak ada email pribadi di production.
- [x] **Test Automation:** 28/28 test suites lulus tanpa cacat.

---

## 3. PANDUAN OPERASIONAL & TROUBLESHOOTING

### Kasus 1: Kasir Lupa Logout di Toko dan Ingin Login di Rumah
1. **Opsi 1 (Otomatis):** Tunggu 30 menit tanpa aktivitas di kasir toko. Sesi di kasir toko otomatis kedaluwarsa dan akun dapat langsung digunakan di rumah.
2. **Opsi 2 (Melalui Owner):** Owner toko dapat mengakses menu manajemen kasir dan memicu RPC `owner_reset_device_session(cashier_id)` untuk mereset sesi kasir seketika.

### Kasus 2: Transaksi Langganan Toko via QRIS Dinamis / Virtual Account
1. Customer/Owner memilih paket *Gen Beta* (Rp 20.000) atau *Gen Gamma* (Rp 30.000).
2. Sistem otomatis memunculkan Midtrans Snap QRIS / VA.
3. Saat pembayaran sukses (`settlement`), Midtrans memicu Webhook ke `/api/payment/midtrans/callback`.
4. Status toko otomatis aktif 100% dan akun Owner dapat langsung digunakan untuk login di POS.

---
*Dokumen resmi PT AlphaGen Ecosystem — Departemen QA & DevOps.*
