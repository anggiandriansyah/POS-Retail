# PT ALPHAGEN ECOSYSTEM
# DOKUMEN AFTER DEPLOYMENT SPRINT 8 (v1.7.0)

**Tanggal:** 29 November 2026  
**Aplikasi:** ALPHOS (Smart Retail OS)  
**Versi Rilis:** v1.7.0 (Production & Development)  
**Disahkan Oleh:** Anggi Andriansyah (Product Owner PT AlphaGen Ecosystem)  

---

## 1. STATUS INFRASTRUKTUR & ENVIRONMENT

| Komponen | Status | Keterangan |
| :--- | :---: | :--- |
| **Vercel Production** | **LIVE (200 OK)** | `https://alphos-smartpos.vercel.app` (Branch `main`) |
| **Vercel Development** | **LIVE (200 OK)** | `https://alphos-smartpos-dev.vercel.app` (Branch `develop`) |
| **Supabase Production** | **ACTIVE** | Project `sbtzajhgchpcdscrwtha` (Migration v2.0.4 applied) |
| **Supabase Development** | **ACTIVE** | Project `tcbhaiyhtndnqgatysmh` (Migration v2.0.4 applied) |
| **GitHub Repository** | **SYNCED** | `anggiandriansyah/POS-Retail` (Tag `v1.7.0`) |

---

## 2. CHECKLIST VERIFIKASI SPRINT 8

- [x] **Single Device Policy:** Login akun yang sama di Device B tertahan saat Device A aktif.
- [x] **Inactivity Timeout (30 Menit):** Pemantau interaksi otomatis melepas sesi dan mengembalikan ke login form.
- [x] **Heartbeat Berkala (2 Menit):** Detak aktivitas berkala menjaga sesi tetap sinkron dengan Supabase.
- [x] **Midtrans White-Label Checkout:** Teks vendor eksternal dihilangkan, digantikan dengan label aman terverifikasi Bank Indonesia.
- [x] **Staff & Owner Isolation:** Kasir hanya dapat dikelola oleh Owner terdaftar; Superadmin bertindak sebagai operator global.
- [x] **Email Protection:** Fitur email transaksional diisolasi di lingkungan dev; tidak ada email pribadi di production.
- [x] **Test Automation:** 28/28 test suites lulus tanpa cacat.

---

## 3. PANDUAN OPERASIONAL & TROUBLESHOOTING

### Kasus: Kasir Lupa Logout di Toko dan Ingin Login di Rumah
1. **Opsi 1 (Otomatis):** Tunggu 30 menit tanpa aktivitas di kasir toko. Sesi di kasir toko otomatis kedaluwarsa dan akun dapat langsung digunakan di rumah.
2. **Opsi 2 (Melalui Owner):** Owner toko dapat mengakses menu manajemen kasir dan memicu RPC `owner_reset_device_session(cashier_id)` untuk mereset sesi kasir seketika.

---
*Dokumen resmi PT AlphaGen Ecosystem — Departemen QA & DevOps.*
