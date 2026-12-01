# 🗺️ ROADMAP BLUEPRINT PASCA-SPRINT 9 (SPRINT 10–11)
## ALPHOS Smart Retail OS • PT AlphaGen Ecosystem

> **Tanggal Disepakati:** 30 November 2026  
> **Product Owner:** Anggi Andriansyah (Mas Gege)  
> **Status:** APPROVED BLUEPRINT (Eksekusi Setelah Sprint 9 Selesai)  

---

## 🎯 Fokus Utama
Memperkuat pembeda nilai antar paket langganan (**Gen Alpha**, **Gen Beta**, **Gen Gamma**) dengan melengkapi siklus utuh operasional toko ritel nyata: dari kulakan supplier, manajemen multi-satuan, kasir lanjutan, QRIS Dinamis anti-kecurangan, hingga laporan laba rugi bersih untuk Owner.

---

## 📦 6 Fitur Terpilih & Penempatan Paket

| No | Fitur | Deskripsi Operasional | GEN ALPHA (Rp 0) | GEN BETA (Rp 20.000) | GEN GAMMA (Rp 30.000) |
| :-: | :--- | :--- | :---: | :---: | :---: |
| **1** | **Hold/Open Bill, Split Pay & Retur** | Simpan antrean kasir/meja, bayar campur (Tunai + QRIS), & retur barang ber-PIN Owner. | — | Hold / Open Bill | **Split Payment & Retur Ber-PIN** |
| **2** | **Multi-Satuan & Varian Produk** | Jual *Ecer / Pak / Dus* dari stok induk yang sama, varian ukuran/rasa, & harga grosir bertingkat. | 1 Harga, 1 Satuan | Varian Dasar | **Multi-Satuan & Harga Grosir** |
| **3** | **Kulakan & Supplier (PO & HPP)** | Catat stok masuk kulakan, daftar supplier, PO, & hitung otomatis **HPP Rata-rata**. | Input Stok Manual | Catat Stok Masuk | **Supplier, Surat PO & HPP Auto** |
| **6** | **Cetak Stiker Barcode & Label Rak** | Generator barcode internal untuk barang lokal/curah + cetak stiker harga rak. | — | — | **Eksklusif Gen Gamma** |
| **7** | **QRIS Dinamis Kasir (Midtrans Core API)** | Munculkan QRIS nominal pas di layar kasir & auto-LUNAS saat webhook *settlement* masuk. | — | — | **Eksklusif Gen Gamma (Skema A)** |
| **8** | **Laba Rugi Bersih (Opex) & Digest Tutup Toko** | Catat biaya operasional (listrik, sewa, gaji) + kirim ringkasan tutup shift otomatis ke Owner. | — | — | **Eksklusif Gen Gamma** |

---

## 💳 Arsitektur Kolaborasi Midtrans untuk Fitur #7 (Skema A — BYO Key / Referral Partner)
* **Endpoint Kasir:** Menggunakan **Midtrans Core API (`POST /v2/charge` dengan `payment_type: "qris"`)**, berbeda dari Snap yang dipakai untuk langganan ALPHOS.
* **Aliran Dana:** Menggunakan kredensial Midtrans milik masing-masing Owner toko (disimpan terenkripsi di `store_settings`), sehingga uang belanja pelanggan langsung masuk ke rekening toko tersebut.
* **Kepatuhan Pajak & Bank Indonesia:** PT AlphaGen Ecosystem tidak menahan/menampung dana pihak ketiga dan bebas risiko pajak omzet merchant.
* **Peluang Bisnis:** Mengajukan pendaftaran sebagai **Midtrans Official POS Referral Partner** untuk mendapatkan komisi/rebate per merchant baru.
