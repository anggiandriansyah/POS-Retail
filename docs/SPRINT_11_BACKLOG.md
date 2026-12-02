# Sprint 11 Backlog — ALPHOS Smart Retail OS (`v1.10.0`)

**Target Rilis:** `v1.10.0` (DEV -> PROD)  
**Aturan Bisnis Wajib:** ALPHOS SmartPOS **tidak menyediakan fitur kasbon, hutang, atau piutang**. Seluruh transaksi kasir wajib lunas saat checkout.

## Daftar 6 Epik Sprint 11

1. **Epik 1 — CRM, Database Member & Poin Loyalti Pelanggan (`customers`):**
   - Manajemen database pelanggan (Nama, No. WA, Email, total belanja, jumlah kunjungan, saldo poin).
   - Pemilihan Member di Kasir (`PosCashier`), akumulasi poin otomatis setiap transaksi lunas (1 poin per Rp 10.000), serta tukar poin menjadi potongan belanja (*Redeem Poin*).
2. **Epik 2 — Promo Otomatis & Paket Bundling (`promos`):**
   - Pengelolaan promo & kode voucher (Diskon Persen, Diskon Nominal, Beli X Gratis Y / Bundling) dengan syarat minimum belanja.
   - Penerapan kode voucher / promo otomatis langsung di Kasir (`PosCashier`).
3. **Epik 3 — Multi-Outlet / Cabang & Transfer Stok Antar Toko (`branches`, `branch_stock_transfers`):**
   - Pengelolaan daftar cabang (default 1 *"Cabang Utama"* agar backward-compatible 100%).
   - Pencatatan mutasi / transfer stok antar cabang beserta riwayat transfer.
4. **Epik 4 — Kirim Struk Digital via WhatsApp (`wa.me`) & Audit Log Aktivitas (`audit_logs`):**
   - Tombol 1-klik **Kirim Struk ke WhatsApp** pada modal struk setelah checkout (gratis, tanpa API WA berbayar).
   - Panel **Audit Log Aktivitas Sensitif** di Laporan untuk memantau retur, transfer stok, promo, dan perubahan data penting.
5. **Epik 5 — Signature Animated Splash Screen (Opsi 2: Barcode Laser Reveal) — Web/WebView & Mobile:**
   - Animasi pembuka eksklusif hanya menggunakan monogram **`A`** resmi ALPHOS: siku *viewfinder* mengunci area tengah -> sapuan garis laser hijau vertikal -> reveal monogram `A` -> transisi mulus (~1.5 detik).
   - Mendukung Dark/Light theme, `prefers-reduced-motion: reduce`, dan `env(safe-area-inset-*)` (WebView) serta `useSafeAreaInsets()` (Mobile).
6. **Epik 6 — Penyelarasan Aplikasi Mobile Android (`mobile/`):**
   - Pemasangan `AnimatedSplash.tsx` (Opsi 2 Barcode Laser Reveal dengan `useNativeDriver: true` & Safe Area) pada entry aplikasi `mobile/`.
   - Penyelarasan utilitas `format` & tipe Sprint 10/11 pada `mobile/`.
