# Sprint 12 Backlog — ALPHOS Smart Retail OS (`v1.11.0`)

**Target Rilis:** `v1.11.0` (DEV -> PROD)  
**Aturan Bisnis Wajib:** ALPHOS SmartPOS **100% transaksi lunas, tanpa fitur kasbon/hutang/piutang**.

## Daftar 10 Epik Sprint 12

1. **Epik 1 — Bulk Import & Update Produk via CSV:** Unduh template CSV resmi ALPHOS, unggah ratusan SKU sekaligus, validasi pratinjau, & simpan massal (`Gen Beta+`).
2. **Epik 2 — Stock Opname & Audit Selisih Fisik Ber-PIN Owner:** Hitung stok fisik vs sistem, kalkulasi nilai selisih HPP (*shrinkage*), approval wajib PIN Owner 6 digit (`Gen Gamma`).
3. **Epik 3 — Manajemen Tanggal Kadaluarsa (`expiry_date` / FEFO Alert):** Kolom tanggal kadaluarsa produk + indikator status H-30 / H-7 / Expired di Inventori (`Gen Beta+`).
4. **Epik 4 — Direct Thermal Printer 58mm/80mm (Web Bluetooth ESC/POS):** Cetak struk langsung ke printer Bluetooth thermal via Web Bluetooth API (`Semua Paket`).
5. **Epik 5 — Laporan Keuangan Bulanan Siap Cetak PDF + Modal "Apa yang Baru" (`SoftwareUpdatesModal`):** Lembar laporan Laba Rugi & metode bayar siap cetak PDF + panel *Release Notes* di header.
6. **Epik 6 — ALPHOS TwinScreen (`/customer-display`):** Layar pelanggan kedua (*BroadcastChannel* lokal & pairing nirkabel 6-digit Supabase Realtime) untuk Live Cart, Promo Billboard, & Auto-QRIS (`Gen Beta` lokal / `Gen Gamma` nirkabel).
7. **Epik 7 — ALPHOS StockIQ (Fast-Moving vs Dead Stock):** Analisis kecepatan laku harian, prediksi hari habis, rupiah modal mengendap di dead stock, & 1-klik salin draft PO ke WA Supplier (`Gen Gamma`).
8. **Epik 8 — ALPHOS StaffTrust (Cashier Scorecard):** Rapor produktivitas & integritas per kasir (Omzet, Transaksi, Basket Size, Selisih Kas Shift, Diskon/Retur, & simulasi insentif) (`Gen Gamma`).
9. **Epik 9 — ALPHOS SpeedDesk (Smart Cash Denominations & POS Lock Screen):** Chip pecahan uang Rupiah kontekstual (`Uang Pas` + pecahan terdekat) & kunci layar kasir sementara ber-PIN (`Semua Paket`).
10. **Epik 10 — Revamp Tampilan & Format Struk + Salinan Kasir & E-Receipt Digital:**
    - 3 Tema Struk Fisik di `Pengaturan Toko`: **`Standar Ritel`** (default), **`Faktur Grosir`**, **`Hemat Kertas`** + **1 QR Code ISO asli di tengah** menuju `/receipt/[invoice]`.
    - Fitur **`Cetak Otomatis Salinan Kasir`** & tombol **`Cetak Salinan Kasir`** (format ringkas `*** SALINAN KASIR ***`).
    - Halaman Struk Digital Publik (`/receipt/[invoice]`): Desain **Fintech Verified E-Receipt (Konsep 4)** bersih tanpa QR/barcode.
