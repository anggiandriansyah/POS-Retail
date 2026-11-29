# 📋 RESEARCH & PRODUCT REQUIREMENTS DOCUMENT (PRD) — SPRINT 9
## FITUR: SYARAT & KETENTUAN (TERMS OF SERVICE) & KEBIJAKAN PRIVASI MANDATORY
### PT ALPHAGEN ECOSYSTEM • ALPHOS SMART RETAIL OS

> **Tanggal Dokumen:** 29 November 2026  
> **Target Pelaksanaan:** Sprint 9  
> **Stakeholder:** Product Owner (Mas Gege), Tim Bisnis, Marcomm, & Tim Engineering  
> **Status:** Siap Menjadi Acuan Eksekusi Sprint 9  

---

## 1. Latar Belakang & Urgensi

Sebagai platform SaaS Point of Sale yang memproses pembayaran digital resmi (*Midtrans Production*) dan mengelola data transaksi ritel (*B2B Multi-Tenant*), ALPHOS wajib memiliki kepatuhan hukum (*legal compliance*) dan perlindungan hak cipta/tanggung jawab bagi **PT AlphaGen Ecosystem**.

Persetujuan Syarat & Ketentuan (*Terms of Service*) serta Kebijakan Privasi (*Privacy Policy*) yang diwajibkan (*mandatory checkbox*) sebelum registrasi akun adalah standar wajib perbankan, Bank Indonesia, dan UU ITE/PDP (Pelindungan Data Pribadi).

---

## 2. Analisis Multidisiplin Tim

```mermaid
flowchart TD
    A["👑 Product Owner & Tim Legal\n(Kepatuhan UU PDP & Audit Trail)"] --> D["📝 Mandatory Checkbox & Modal S&K\n(RegistrationModal & LoginPage)"]
    B["💼 Tim Bisnis SaaS\n(Ketentuan Refund, SLA & Batas Tanggung Jawab)"] --> D
    C["📢 Tim Marcomm & UX\n(Bahasa Ramah UMKM & Transparan)"] --> D
    D --> E["💾 Database Supabase\n(terms_accepted_at, version, ip_address)"]
```

### A. Sudut Pandang Bisnis (*Business & Legal*)
1. **Pembatasan Tanggung Jawab (*Limitation of Liability*):**
   - PT AlphaGen Ecosystem menyediakan software POS "sebagaimana adanya" (*as-is*). Toko bertanggung jawab penuh atas kebenaran harga, stok barang, dan kepatuhan perpajakan tokonya.
   - Sistem tidak bertanggung jawab atas kerugian finansial akibat kelalaian operasional kasir (misal salah ketik uang kembalian).
2. **Kebijakan Langganan & Pengembalian Dana (*Subscription & Refund Policy*):**
   - Biaya paket langganan (*Gen Beta* Rp 20.000 / *Gen Gamma* Rp 30.000) yang telah terbayar tidak dapat di-*refund* (*non-refundable*), kecuali jika terjadi kegagalan sistem terverifikasi dari payment gateway.
3. **Penyalahgunaan Platform (*Acceptable Use Policy*):**
   - Hak mutlak bagi ALPHOS untuk membekukan atau menonaktifkan akun toko yang terbukti memperjualbelikan barang terlarang/ilegal menurut hukum Republik Indonesia.

---

### B. Sudut Pandang Marcomm (*Marketing & Communications*)
1. **Redaksional yang Ramah & Menumbuhkan Rasa Percaya:**
   - Menghindari kalimat hukum yang kaku dan menakut-nakuti pedagang kecil/UMKM.
   - Pilihan kalimat pada checkbox formulir:
     > `[ ] Saya telah membaca dan menyetujui Syarat & Ketentuan serta Kebijakan Privasi ALPHOS by AlphaGen.`
2. **Pengalaman Pengguna (*Seamless Reading Experience*):**
   - Teks **Syarat & Ketentuan** dan **Kebijakan Privasi** berupa tautan interaktif yang membuka *Modal Pop-up* atau *Slide-over Drawer* bersih tanpa meninggalkan halaman registrasi.
   - Dilengkapi tombol *"Saya Mengerti & Setuju"* di bagian bawah dokumen S&K untuk otomatis mencentang kotak persetujuan.

---

### C. Sudut Pandang Product Owner & Engineering (*Technical Architecture*)
1. **Mandatory Gate Validation:**
   - Tombol *"Bayar Sekarang"* (Midtrans) atau *"Daftar Akun Toko"* **wajib dalam status disabled** sampai kotak centang S&K bernilai `true`.
   - Validasi sisi server / Supabase untuk memastikan data tidak dapat di-bypass via API.
2. **Audit Trail di Database Supabase (`public.profiles` & `subscription_registrations`):**
   Menambahkan kolom pencatatan hukum:
   - `terms_accepted BOOLEAN DEFAULT FALSE`
   - `terms_version TEXT DEFAULT 'v1.0'`
   - `terms_accepted_at TIMESTAMPTZ`
   - `terms_ip_address TEXT` (opsional untuk audit fraud)

---

## 3. Rencana Komponen & File Terdampak di Sprint 9

1. **Frontend UI:**
   - `src/components/RegistrationModal.tsx` — Menambahkan checkbox persetujuan dan modal S&K.
   - `src/components/LoginPage.tsx` — Menambahkan checkbox persetujuan pada tab registrasi mandiri.
   - `src/components/TermsAndPrivacyModal.tsx` — Komponen baru berisi naskah resmi S&K dan Kebijakan Privasi.
2. **Database Migration:**
   - `supabase/migrations/v2_0_5_terms_and_conditions.sql` — Menambah kolom audit trail S&K pada profil toko.

---
*Disusun oleh Tim Kolaborasi Bisnis, Marcomm, PO, dan Engineering PT AlphaGen Ecosystem.*
