# 📋 SPRINT 9 OFFICIAL BACKLOG & EXECUTION NOTES
## ALPHOS Smart Retail OS • Target Rilis: v1.8.0
### PT AlphaGen Ecosystem

> **Tanggal Dokumen:** 30 November 2026  
> **Product Owner & Team Leader:** Anggi Andriansyah (Mas Gege)  
> **Status:** APPROVED & READY FOR SPRINT PLANNING / EXECUTION  
> **Total Estimasi:** 16 Story Points (SP)  

---

## 🎯 Sprint Goal
Menghadirkan perlindungan hukum penuh (*Legal & Compliance Shield*) melalui persetujuan Syarat & Ketentuan (S&K) serta Kebijakan Privasi mandatory di **seluruh alur registrasi** (Paket Berbayar, Paket Freemium Gen Alpha, dan Tab Sign Up Login), merekam bukti audit trail hukum di Supabase, serta mengoptimalkan aktivasi merchant baru melalui *Onboarding Guide* dan kustomisasi struk kasir profesional.

---

## 🏗️ Diagram Alur Registrasi & Legal Gate (Sprint 9)

```mermaid
flowchart TD
    A["👤 Calon Pengguna / Merchant"] --> B{"Pintu Masuk Pendaftaran"}
    
    B -->|"Titik 1: Landing Page / Modal Paket"| C["RegistrationModal.tsx\n(Gen Alpha Rp 0, Gen Beta Rp 20k, Gen Gamma Rp 30k)"]
    B -->|"Titik 2: Portal Login"| D["LoginPage.tsx (Tab Sign Up)"]
    
    C --> E["☑️ Checkbox Mandatory S&K & UU PDP\n'[ ] Saya menyetujui Syarat & Ketentuan...'"]
    D --> E
    
    E --> F{"Kotak Dicentang?"}
    F -->|"TIDAK"| G["🚫 Tombol Submit / Bayar Terkunci DISABLED\n(Attempt submit: Muncul Alert Merah Interaktif)"]
    F -->|"YA"| H["📖 Opsional: Buka TermsAndPrivacyModal.tsx\n(Baca Dokumen Resmi v1.0.0 & Klik 'Saya Setuju')"]
    
    H --> I["✅ Tombol Aktif (Lanjutkan Pembayaran / Buat Akun)"]
    F -->|"YA"| I
    
    I --> J["💾 Supabase RPC & Profiles Table\n(terms_accepted = true, terms_version = 'v1.0', terms_accepted_at = NOW())"]
    J --> K["🚀 Masuk Dashboard Toko (Trigger Epik 3 Onboarding Guide)"]
```

---

## 📦 Rincian Epik & User Stories Backlog

### 🔥 EPIK 1: Mandatory S&K Checkbox & Interactive Reading Modal (P0 — 5 SP)
*Mencakup seluruh pintu registrasi (Semua Paket Berbayar, Paket Free Gen Alpha, dan Menu Sign Up).*

* **US-1.1: Komponen Modal Pembaca Dokumen S&K (`TermsAndPrivacyModal.tsx`)**
  * **Deskripsi:** Pop-up modal / responsive drawer bersih yang menampilkan naskah resmi Draft v1.0.0 (10 pasal S&K & Kebijakan Privasi UU PDP No. 27 Tahun 2022).
  * **Fitur:** Bebas horizontal overflow, scrollable, dark/light theme aware, dan tombol aksi *"Saya Mengerti & Setuju"* di bagian bawah untuk otomatis mencentang checkbox dan menutup modal.
  * **File:** `src/components/TermsAndPrivacyModal.tsx`.

* **US-1.2: Mandatory Gate di Modal Paket Langganan (`RegistrationModal.tsx`)**
  * **Deskripsi:** Checkbox persetujuan wajib sebelum melakukan aktivasi paket *Gen Alpha* (Rp 0), *Gen Beta* (Rp 20.000), atau *Gen Gamma* (Rp 30.000).
  * **Kriteria Penerimaan:**
    * Checkbox wajib bernilai `true`.
    * Tombol *"Mulai Sekarang (Gratis)"* dan *"Lanjutkan Pembayaran (Midtrans)"* berstatus `disabled` jika belum dicentang.
    * Teks S&K dapat diklik untuk memunculkan `TermsAndPrivacyModal`.

* **US-1.3: Mandatory Gate di Tab Sign Up Portal Login (`LoginPage.tsx`)**
  * **Deskripsi:** Checkbox persetujuan wajib pada formulir pendaftaran akun mandiri di bawah kolom konfirmasi kata sandi.
  * **Kriteria Penerimaan:**
    * Tombol *"Daftar Akun Baru"* berstatus `disabled` jika checkbox belum dicentang.
    * Keyboard bypass (tekan *Enter*) dicegah dengan alert merah: *"Anda wajib membaca dan menyetujui Syarat & Ketentuan serta Kebijakan Privasi sebelum mendaftar."*

---

### 💾 EPIK 2: Database Audit Trail S&K di Supabase (P0 — 3 SP)
*Perekaman bukti hukum otentik di cloud database untuk mencegah dispute/sengketa di masa mendatang.*

* **US-2.1: Migrasi Database `v2_0_5_terms_and_conditions.sql`**
  * Menambahkan kolom audit pada tabel `public.profiles` dan `public.subscription_registrations`:
    * `terms_accepted` (`BOOLEAN NOT NULL DEFAULT FALSE`)
    * `terms_version` (`TEXT NOT NULL DEFAULT 'v1.0'`)
    * `terms_accepted_at` (`TIMESTAMPTZ`)
* **US-2.2: Hardening RPC & Server Validation**
  * Memperbarui fungsi Supabase RPC `submit_subscription_registration` untuk mewajibkan parameter `p_terms_accepted = true`.
  * Menolak payload registrasi jika tidak menyertakan bukti persetujuan S&K.

---

### 🚀 EPIK 3: Welcome Onboarding Guide Toko Baru (P1 — 5 SP)
*First-Time User Experience (FTUE) untuk membantu pemilik toko baru langsung siap bertransaksi dalam < 5 menit.*

* **US-3.1: Widget Onboarding Checklist Interaktif**
  * Tampil pada dashboard toko yang baru pertama kali login:
    1. **Langkah 1:** Lengkapi Info Toko (Nama, Alamat, No. HP Struk).
    2. **Langkah 2:** Tambah Produk Pertama (Input 1 SKU / barcode).
    3. **Langkah 3:** Uji Transaksi Kasir (Simulasi penjualan perdana).
  * Dilengkapi progress indicator (misal: "Progres Setup: 1/3 Selesai") dan tombol minimize/dismiss.

---

### 🖨️ EPIK 4: Struk Thermal Kasir & Toko Disclaimer (P2 — 3 SP)
*Standarisasi cetak struk kasir mini untuk toko ritel fisik.*

* **US-4.1: Pengaturan Catatan Kaki Struk (`StoreSettingsForm.tsx`)**
  * Owner toko dapat memasukkan teks footer struk kustom atau memilih template:
    * *Template A:* "Barang yang sudah dibeli tidak dapat ditukar/dikembalikan."
    * *Template B:* "Simpan struk ini sebagai bukti pembayaran yang sah."
* **US-4.2: Optimalisasi Print CSS (58mm & 80mm)**
  * Layout cetak struk presisi, tidak terpotong garis tepi, dan mendukung logo toko.

---

### 📡 OPERATIONAL TRACK: Pemantauan Aktivasi Midtrans Production
* Tim tetap memantau berkala email notifikasi dari Midtrans (`alphagen.ecosystem@gmail.com`) terkait persetujuan channel QRIS & Virtual Account.
* Begitu channel aktif di dashboard Midtrans, sistem Snap pembayaran real money otomatis menyajikan channel tersebut tanpa perlu perubahan kode.

---

## 📌 Checklist Definisi Selesai (Definition of Done - DoD)
- [ ] Seluruh tombol pendaftaran (Modal & Sign Up Tab) terkunci sebelum S&K dicentang.
- [ ] Modal S&K responsif dan dapat dibaca dengan lancar di mobile & desktop.
- [ ] Kolom `terms_accepted`, `terms_version`, dan `terms_accepted_at` terisi akurat di Supabase DEV & PROD.
- [ ] Zero-warning pada linter (`oxlint`).
- [ ] Zero-error pada typecheck (`tsc --noEmit`).
- [ ] Seluruh unit & integration test passing 100%.
- [ ] Berhasil *compile* `next build` tanpa error.
- [ ] Sinkronisasi dokumentasi versi sesuai SOP SemVer.
