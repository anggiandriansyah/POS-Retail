# 🚀 DOKUMEN AFTER DEPLOYMENT — ALPHOS `v1.8.0` (PRODUCTION)
### PT AlphaGen Ecosystem • Status Operasional & Lingkungan Pasca-Rilis

> **Tanggal Deployment:** 1 Desember 2026  
> **Versi Live Production:** `v1.8.0`  
> **Tag GitHub:** `v1.8.0` (Branch `main`)  

---

## 1. Matriks Infrastruktur & Endpoint Aktif

| Komponen | Lingkungan | Status | Keterangan |
| :--- | :--- | :---: | :--- |
| **Web Production** | `https://alphos-smartpos.vercel.app/` | **LIVE (200 OK)** | Branch `main` (`v1.8.0`) |
| **Web Development** | `https://alphos-smartpos-dev.vercel.app/` | **LIVE (200 OK)** | Branch `develop` (`v1.8.0`) |
| **Supabase Production** | `sbtzajhgchpcdscrwtha.supabase.co` | **MIGRATED v2.0.5** | Audit trail S&K & `receipt_logo_url` aktif |
| **Supabase Development** | `tcbhaiyhtndnqgatysmh.supabase.co` | **MIGRATED v2.0.5** | Terisolasi dari Production |
| **Midtrans Production** | `app.midtrans.com` | **CONFIGURED** | Menunggu persetujuan aktivasi channel QRIS/VA dari tim Midtrans |

---

## 2. Catatan Operasional Pasca-Deployment
1. **Verifikasi Pendaftaran S&K:** Pastikan setiap akun baru yang mendaftar melalui *Landing Page* maupun *Sign Up* tercatat memiliki `terms_accepted = true` dan `terms_version = 'v1.0.0'`.
2. **Pengaturan Logo Struk:** Akun *Gen Alpha* (Free) otomatis terkunci pada bagian unggah logo struk; akun *Gen Beta* & *Gen Gamma* dapat langsung mengunggah logo maksimal 2 MB (`384 × 120 px`).
3. **Pemantauan Midtrans:** Terus pantau inbox `alphagen.ecosystem@gmail.com` untuk notifikasi aktifnya channel QRIS & Virtual Account.
