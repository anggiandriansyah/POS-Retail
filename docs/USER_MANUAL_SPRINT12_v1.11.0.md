# Panduan Pengguna (User Manual) ALPHOS SmartPOS — Sprint 12 (`v1.11.0`)

Dokumen ini adalah panduan operasional resmi untuk **10 Epik Sprint 12 (`v1.11.0`)** di **ALPHOS Smart Retail OS**.

> **Aturan Bisnis Utama:** ALPHOS SmartPOS **100% transaksi lunas, tanpa fitur kasbon, hutang, atau piutang**.

---

## 1. Tampilan & Format Struk, Salinan Kasir & E-Receipt Digital (Epik 10)
- **Pengaturan Toko -> Tampilan & Format Struk Fisik:**
  - **Standar Ritel (Default):** Format 2-baris rata kiri-kanan presisi, rekap `Total Barang`, status `LUNAS`, dan **1 QR Code ISO asli di tengah** untuk scan E-Receipt.
  - **Faktur Grosir (`Gen Beta+`):** Format tabel kolom padat + banner sorotan `ANDA HEMAT`.
  - **Hemat Kertas (`Gen Beta+`):** Format 1-baris cepat dengan QR tengah ringkas.
  - **Toggle `Cetak Otomatis Salinan Kasir`:** Otomatis mencetak sobekan ringkas **`*** SALINAN KASIR ***`** tanpa QR untuk arsip laci.
- **Modal Struk:** Tersedia tombol **`Cetak Salinan Kasir`** dan **`Bluetooth 58mm`** (Direct ESC/POS Web Bluetooth — Epik 4).
- **Struk Digital Publik (`/receipt/[invoice]`):** Tampil menggunakan desain **Fintech Verified E-Receipt (Konsep 4)** bersih tanpa QR/barcode saat dibuka dari scan QR atau WhatsApp.

## 2. ALPHOS TwinScreen & SpeedDesk di Kasir (Epik 6 & Epik 9)
- **TwinScreen (`Layar Pelanggan`):** Klik tombol **Layar Pelanggan** di kanan atas keranjang untuk membuka `/customer-display` (sinkron lokal `<5ms` via `BroadcastChannel`, atau hubungkan tablet/HP bekas lewat **Kode Pairing 6 Digit** di paket `Gen Gamma`). Menampilkan Promo Aktif saat idle, Live Cart saat scan, dan QRIS otomatis saat checkout.
- **SpeedDesk:** Chip pecahan uang Rupiah otomatis menyesuaikan total belanja (`Pas` + pecahan terdekat), plus tombol **`Kunci`** untuk mengunci layar kasir sementara ber-PIN tanpa menghapus keranjang.

## 3. Bulk Import CSV, Stock Opname PIN & Expiry Date (Epik 1, 2, 3)
- **Import CSV (`Gen Beta+`):** Di tab **Produk & Stok**, klik **Import CSV** -> unduh template resmi -> unggah ratusan SKU sekaligus.
- **Tanggal Kadaluarsa (`Gen Beta+`):** Isi field **Tanggal Kadaluarsa** pada form produk; sistem otomatis memberi peringatan H-30 di panel **StockIQ**.
- **Stock Opname (`Gen Gamma`):** Masukkan jumlah hitung fisik pada panel **Stock Opname & Audit Selisih Fisik**, cek nilai Rupiah selisih HPP, lalu masukkan **PIN Owner 6 Digit** untuk finalisasi.

## 4. ALPHOS StockIQ, StaffTrust, Laporan PDF & Apa yang Baru (Epik 5, 7, 8)
- **StockIQ (`Gen Gamma`):** Deteksi barang laris hampir habis + tombol **`Salin Draft PO ke WA Supplier`**, serta total Rupiah **Modal Mengendap di Dead Stock (>30 hari)**.
- **StaffTrust (`Gen Gamma`):** Rapor per kasir (Transaksi, Omzet, Rata-rata Struk, Diskon Manual, Selisih Shift, & simulasi `% Bonus`).
- **Laporan Keuangan Siap Cetak PDF (`Gen Gamma`):** Rekap Omzet, HPP, Laba Kotor, PPN, & Metode Bayar siap cetak PDF.
- **Apa yang Baru (`SoftwareUpdatesModal`):** Klik badge versi **`v1.11.0`** di header dashboard kapan saja untuk melihat daftar pembaruan sistem.
