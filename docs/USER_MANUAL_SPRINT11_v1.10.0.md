# Panduan Pengguna (User Manual) ALPHOS SmartPOS — Sprint 11 (`v1.10.0`)

Dokumen ini adalah panduan operasional resmi untuk fitur baru **Sprint 11 (`v1.10.0`)** di **ALPHOS Smart Retail OS** (Web/WebView & Mobile Android).

> **Aturan Bisnis Utama:** ALPHOS SmartPOS **tidak menyediakan fitur kasbon, hutang, atau piutang**. Seluruh transaksi kasir wajib lunas saat checkout.

---

## Ringkasan Akses Paket Sprint 11

| Fitur Sprint 11 | Gen Alpha (Free) | Gen Beta | Gen Gamma / Superadmin |
| --- | :---: | :---: | :---: |
| **Signature Splash Screen Logo `A` (Barcode Laser Reveal)** | Aktif | Aktif | Aktif |
| **CRM, Database Member & Poin Loyalti** | Terkunci | Aktif | Aktif |
| **Kirim Struk Digital ke WhatsApp Member (`wa.me`)** | Terkunci | Aktif | Aktif |
| **Promo Otomatis, Bundling & Kode Voucher** | Terkunci | Terkunci | Aktif |
| **Multi-Outlet / Cabang & Transfer Stok Antar Toko** | Terkunci | Terkunci | Aktif |
| **Audit Log Aktivitas Sensitif Toko & Cabang** | Terkunci | Terkunci | Aktif |

---

## 1. Signature Splash Screen Logo `A` (Opsi 2: Barcode Laser Reveal)
- **Web & WebView (`AlphosSplashScreen.tsx`):** Tampil otomatis sekali per sesi pembukaan aplikasi (~1.5 detik) dengan animasi *viewfinder* scanner mengunci -> sapuan laser emerald vertikal -> reveal monogram **`A`** ALPHOS, dilengkapi padding `env(safe-area-inset-*)` dan dukungan `prefers-reduced-motion: reduce`.
- **Mobile Android (`mobile/src/components/AnimatedSplash.tsx`):** Berjalan 60fps menggunakan `useNativeDriver: true` + `SafeAreaView` & `StatusBar.currentHeight` agar presisi dan aman dari *notch* / *gesture bar*.

## 2. CRM, Member & Poin Loyalti Pelanggan (`CustomerLoyaltyPanel` & `PosCashier`)
1. Buka tab **Laporan & Dashboard** -> panel **CRM, Member & Poin Loyalti**.
2. Daftarkan pelanggan baru (Nama, No. WhatsApp, Email opsional).
3. Di tab **Mode Kasir**, pilih nama **Member** pada dropdown sebelum menekan **Bayar**.
4. Setiap transaksi lunas otomatis menambahkan **1 poin per Rp 10.000**, memperbarui total belanja & jumlah kunjungan, serta mengarahkan tombol **Kirim Struk WA** langsung ke nomor WhatsApp member tersebut.

## 3. Promo Otomatis, Paket Bundling & Kode Voucher (`PromoBundleManager` & `PosCashier`)
1. Buka tab **Produk & Stok** -> panel **Promo Otomatis & Paket Bundling**.
2. Buat aturan promo baru (Voucher Persen `%`, Voucher Nominal `Rp`, Paket Bundling, atau Beli 2 Gratis 1) beserta Kode Voucher & Minimal Belanja.
3. Di **Mode Kasir**, masukkan kode voucher pada kolom **Voucher** lalu klik **Pakai** untuk menerapkan potongan secara instan.

## 4. Multi-Outlet / Cabang & Transfer Stok Antar Toko (`BranchTransferPanel`)
1. Buka tab **Produk & Stok** -> panel **Multi-Outlet / Cabang & Transfer Stok** (secara default sudah tersedia **Cabang Utama / HQ-01** agar data lama tetap aman).
2. Tambahkan cabang baru (Nama, Kode Cabang, Alamat).
3. Untuk memindahkan stok antar outlet, pilih **Dari Cabang**, **Ke Cabang Tujuan**, **Produk**, dan **Jumlah Transfer**, lalu klik **Kirim Transfer Stok**.

## 5. Audit Log Aktivitas Toko & Cabang (`AuditLogPanel`)
- Buka tab **Laporan & Dashboard** -> panel **Audit Log Aktivitas Toko & Cabang**.
- Setiap aksi penting (*Retur/Void PIN, Transfer Stok Cabang, Pembuatan Promo, Pendaftaran Member*) tercatat otomatis beserta waktu, nama cabang, pengguna, dan rinciannya.
