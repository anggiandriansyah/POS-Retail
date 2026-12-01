# Panduan Pengguna (User Manual) ALPHOS SmartPOS - Sprint 10 (Target Rilis `v1.9.0`)

Dokumen ini adalah panduan operasional resmi untuk seluruh fitur baru pada **Sprint 10 (Retail Suite - 8 Epik)** di **ALPHOS SmartPOS**.

---

## Ringkasan Akses Paket (Epik 1: Package Feature Gate)

ALPHOS mengelompokkan fitur berdasarkan paket langganan toko (`subscription_tier`):

| Fitur Sprint 10 | Gen Alpha (Free) | Gen Beta | Gen Gamma / Superadmin |
| --- | :---: | :---: | :---: |
| **Custom Logo Struk** | Terkunci | Aktif | Aktif |
| **Tahan / Hold Bill (Open Bill)** | Terkunci | Aktif | Aktif |
| **Varian Produk** | Terkunci | Aktif | Aktif |
| **Split Payment (Tunai + QRIS/Transfer)** | Terkunci | Terkunci | Aktif |
| **Retur / Void Transaksi + PIN Owner 6 Digit** | Terkunci | Terkunci | Aktif |
| **Multi-Satuan (Ecer/Pak/Dus) & Harga Grosir Bertingkat** | Terkunci | Terkunci | Aktif |
| **Manajemen Supplier, PO Kulakan & HPP Otomatis** | Terkunci | Terkunci | Aktif |
| **Generator & Cetak Label Harga/Barcode** | Terkunci | Terkunci | Aktif |
| **QRIS Dinamis Kasir (Midtrans Core API - Skema A)** | Terkunci | Terkunci | Aktif |
| **Biaya Operasional (Opex) & Laba Rugi Bersih** | Terkunci | Terkunci | Aktif |

---

## 1. Pengaturan PIN Otorisasi Owner & QRIS Dinamis Toko (Epik 1 & Epik 7)

**Lokasi Menu:** `Pengaturan Toko`

1. **PIN Otorisasi Owner (6 Digit):**
   - Masukkan 6 digit angka pada kolom **PIN Otorisasi Owner (6 Digit)** (default awal: `123456`).
   - PIN ini wajib dimasukkan saat kasir atau admin melakukan **Retur / Void Transaksi** agar stok & omzet tetap aman.
2. **QRIS Dinamis Kasir (Midtrans Core API - Skema A / BYO Key):** *(Khusus Gen Gamma)*
   - Centang **Mode Production** jika menggunakan akun Midtrans Live (biarkan tidak tercentang untuk Sandbox).
   - Isi **Midtrans Server Key** dan **Midtrans Client Key** milik toko Anda.
   - Klik **Simpan Pengaturan**. Dana QRIS pelanggan akan langsung masuk ke rekening Midtrans milik toko Anda sendiri.

---

## 2. Kasir POS: Tahan Bill, Split Payment, Varian/Grosir & QRIS Dinamis (Epik 2, 4, 7)

**Lokasi Menu:** `Kasir (POS)`

### A. Tahan / Hold Bill & Panggil Ulang (Gen Beta+)
1. Tambahkan produk ke keranjang seperti biasa.
2. Klik tombol **Tahan / Hold Bill**, lalu isi nama/catatan bill (contoh: `Meja 4 - Budi` atau `Ibu Ani ambil nanti`).
3. Keranjang akan dikosongkan dan bill tersimpan ke daftar **Bill Tertahan**.
4. Untuk melanjutkan pembayaran, buka daftar **Bill Tertahan** dan klik **Lanjutkan** pada bill yang diinginkan (atau **Hapus** jika batal).

### B. Varian, Multi-Satuan & Harga Grosir Otomatis (Epik 4)
- Jika produk memiliki **Varian** atau **Multi-Satuan**, dropdown pemilih **Varian** dan **Satuan** (`Ecer / Pak / Dus`) akan muncul langsung di baris item keranjang.
- Jika produk memiliki **Harga Grosir Bertingkat**, saat jumlah (`qty`) item di keranjang mencapai batas minimum grosir (`min_qty`), harga satuan otomatis menyesuaikan ke tarif grosir.

### C. Split Payment (Gen Gamma)
1. Aktifkan opsi **Split Bayar** di panel pembayaran.
2. Masukkan nominal pembayaran pertama (**Tunai**) dan metode pelunasan kedua (**QRIS** atau **Transfer**).
3. Selesaikan transaksi; sistem mencatat metode gabungan pada riwayat & struk.

### D. QRIS Dinamis Kasir (Gen Gamma)
1. Pilih metode pembayaran **QRIS** pada total belanja (pastikan kredensial Midtrans toko sudah diisi di `Pengaturan Toko`).
2. Sistem memanggil endpoint `/api/pos/qris-dynamic` dan menampilkan kode QRIS dinamis sesuai nominal persis tagihan.
3. Pelanggan melakukan scan; kasir dapat menekan **Cek Status QRIS** (`/api/pos/qris-status`) untuk verifikasi otomatis sebelum transaksi diselesaikan.

---

## 3. Inventori: Varian, Multi-Unit, Grosir, Label Barcode & PO Kulakan (Epik 4, 5, 6)

**Lokasi Menu:** `Inventori / Produk`

### A. Mengatur Varian, Multi-Satuan & Harga Grosir di Produk
1. Klik **Tambah Produk** atau **Edit** pada salah satu produk.
2. Isi kolom opsional berikut sesuai kebutuhan:
   - **Varian Produk (Gen Beta+):** Format `Nama:SelisihHarga` dipisah koma. Contoh: `Original:0, Pedas:2000, Jumbo:5000`.
   - **Multi-Satuan (Gen Gamma):** Format `Nama=IsiPcs:Harga` dipisah koma. Contoh: `Pak=10:45000, Dus=24:100000`.
   - **Harga Grosir Bertingkat (Gen Gamma):** Format `MinQty:HargaSatuan` dipisah koma. Contoh: `5:14000, 10:13000`.

### B. Cetak Label Harga & Barcode Rak (Epik 6 - Gen Gamma)
1. Pada tabel produk, klik tombol ikon **Label Barcode** di baris produk yang ingin dicetak.
2. Pada modal **Cetak Label Harga & Barcode**, atur jumlah salinan label yang ingin dicetak.
3. Klik **Cetak Label** untuk mencetak grid stiker barcode SVG + nama produk + harga jual via dialog print browser/printer termal.

### C. Manajemen Supplier & Purchase Order / Kulakan (Epik 5 - Gen Gamma)
1. Buka panel **Supplier & Kulakan (PO)** di halaman Inventori.
2. **Tambah Supplier:** Simpan nama supplier, kontak/telepon, dan alamat.
3. **Buat Purchase Order (PO):** Pilih supplier, pilih produk, masukkan jumlah kulakan dan harga beli per unit.
4. **Terima Barang (Receive PO):** Saat barang tiba, klik **Terima Stok**. Sistem otomatis menambah stok produk dan menghitung ulang **Harga Modal (HPP) Rata-Rata Tertimbang (Weighted Average Cost)**.

---

## 4. Laporan & Riwayat: Retur/Void Ber-PIN & Laba Rugi Bersih (Epik 3 & Epik 8)

**Lokasi Menu:** `Laporan & Riwayat`

### A. Retur / Void Transaksi dengan PIN Owner (Epik 3 - Gen Gamma)
1. Cari transaksi pada daftar **Riwayat Transaksi**, lalu klik tombol **Retur / Void**.
2. Masukkan **Alasan Retur** dan **PIN Otorisasi Owner (6 Digit)**.
3. Jika PIN valid, sistem mencatat retur di `transaction_returns` dan mengembalikan stok produk ke inventori secara otomatis.

### B. Biaya Operasional (Opex), Laba Rugi Bersih & Ringkasan Tutup Toko (Epik 8 - Gen Gamma)
1. Pada panel **Laba Rugi Bersih & Biaya Operasional (Opex)**, catat pengeluaran harian/bulanan (contoh: Listrik, Gaji, Plastik Kemasan, Sewa).
2. Sistem menghitung otomatis:
   - **Omzet Kotor** - **HPP (Modal Terjual)** = **Laba Kotor**
   - **Laba Kotor** - **Total Biaya Operasional (Opex)** = **Laba Bersih**
3. Klik **Salin Ringkasan Tutup Toko (WA)** untuk menyalin laporan ringkas siap kirim ke WhatsApp Owner.

---

## 5. Bukti Uji Coba Langsung (Live Evidence - DEV `v1.9.0`)

Pengujian langsung dilakukan pada **`https://alphos-smartpos-dev.vercel.app/`** (versi live **`Smart Retail OS • v1.9.0`**) menggunakan akun `anggitest123` (role `OWNER`, paket aktif **Gen Alpha / Free**, `Shift: CLOSED`). Pengujian ini sekaligus memvalidasi **Epik 1 (Package Feature Gate)** berjalan akurat di produksi DEV.

### 5.1 Pengaturan Toko: PIN Otorisasi Owner & QRIS Dinamis (Epik 1 & 7)
![Pengaturan PIN Owner dan QRIS Dinamis Skema A](./evidence/sprint10/01_settings_pin_qris.png)

### 5.2 Mode Kasir (POS): Keranjang Belanja & Gate Shift/Paket (Epik 2)
![Mode Kasir POS v1.9.0](./evidence/sprint10/02_pos_cashier_cart.png)

### 5.3 Inventori: Daftar Produk & Panel Supplier / PO Kulakan (Epik 5 & 6)
![Daftar Produk dan Panel Supplier PO](./evidence/sprint10/03_inventory_supplier_gate.png)

### 5.4 Inventori: Form Varian, Multi-Satuan & Harga Grosir Bertingkat (Epik 4)
![Form Edit Produk Varian Multi-Satuan Grosir](./evidence/sprint10/04_product_variants_wholesale.png)

### 5.5 Laporan & Riwayat: Riwayat Transaksi & Panel Opex / Laba Rugi Bersih (Epik 3 & 8)
![Laporan Riwayat Transaksi dan Opex Laba Rugi](./evidence/sprint10/05_reports_history_opex.png)

> **Catatan Uji Paket:** Pada akun **Gen Alpha (Free)** dengan `Shift: CLOSED`, fitur **Gen Gamma** (`QRIS Dinamis Kasir`, `Supplier & PO`, `Opex & Laba Rugi Bersih`, `Label Barcode`, `Retur/Void`, `Split Bayar`, `Multi-Satuan`, `Grosir`) serta fitur **Gen Beta** (`Varian Produk`, `Hold Bill`) tampil terkunci sesuai matriks **Epik 1**. Saat toko menggunakan paket **Gen Beta** / **Gen Gamma** (atau `superadmin`) dengan shift aktif (`OPEN`), seluruh kontrol interaktif tersebut otomatis terbuka.

---

## 6. Bukti Uji Coba Lengkap Mode Terbuka / Unlocked (Superadmin DEV `v1.9.0`, `Shift: OPEN`)

Pengujian fungsional penuh dijalankan pada **`https://alphos-smartpos-dev.vercel.app/`** menggunakan akun **Superadmin DEV** (`SUPERADMIN`, `Shift: OPEN` modal Rp 100.000, `Smart Retail OS • v1.9.0`):

### 6.1 Pengaturan Toko: PIN Owner & QRIS Dinamis Midtrans Core API (Unlocked)
![Pengaturan PIN Owner dan QRIS Dinamis Unlocked](./evidence/sprint10/06_settings_pin_qris_unlocked.png)

### 6.2 Kasir POS: Tahan Nota, Kosongkan (UI Sinkron) & Split Payment Aktif
![Kasir Tahan Nota Kosongkan dan Split Payment](./evidence/sprint10/07_pos_hold_split_unlocked.png)

### 6.3 Kasir POS: Modal Daftar Antrean Nota Tersimpan (Hold Bill)
![Modal Antrean Hold Bill](./evidence/sprint10/08_pos_held_bill_modal.png)

### 6.4 Inventori: Modal Cetak Stiker Barcode & Label Harga Rak (Epik 6)
![Modal Cetak Stiker Barcode dan Label Harga Rak](./evidence/sprint10/09_inventory_barcode_modal.png)

### 6.5 Inventori: Panel Manajemen Supplier, PO Kulakan & HPP Otomatis (Epik 5)
![Panel Supplier dan PO Kulakan Unlocked](./evidence/sprint10/10_inventory_supplier_po_unlocked.png)

### 6.6 Inventori: Form Produk Varian, Multi-Satuan & Harga Grosir Bertingkat (Epik 4)
![Form Produk Varian Multi-Satuan Grosir Unlocked](./evidence/sprint10/11_product_variants_wholesale_unlocked.png)

### 6.7 Laporan: Panel Biaya Operasional (Opex), Laba Rugi Bersih & Ringkasan WA (Epik 8)
![Panel Opex dan Laba Rugi Bersih Unlocked](./evidence/sprint10/12_reports_opex_profit_unlocked.png)

### 6.8 Laporan: Modal Retur / Void Transaksi Ber-PIN Owner (Epik 3)
![Modal Retur Void dengan PIN Owner](./evidence/sprint10/13_reports_return_modal_unlocked.png)

### 6.9 Laporan: Hasil Uji Submit Retur (`INV-20261201-225245-638`) & Pemulihan Stok
![Konfirmasi Retur Berhasil dan Stok Dipulihkan](./evidence/sprint10/14_reports_return_success.png)
