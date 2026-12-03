# Panduan Pengguna Sprint 13: ALPHOS Smart Retail OS (`v1.12.0`)

## 1. Memilih Siklus Langganan & Uji Coba 30 Hari
- Buka halaman depan ALPHOS bagian **Paket** lalu pilih siklus **Bulanan**, **Tahunan** (lebih hemat hingga 37%), atau **Selamanya** (harga promo khusus 100 pendaftar pertama sebelum otomatis kembali ke tarif reguler).
- Setiap toko baru otomatis mendapat **Uji Coba Gen Gamma 30 Hari**. Jika melewati jatuh tempo tanpa perpanjangan, tersedia masa tenggang **3 hari (H+3)** sebelum akun beralih aman ke paket gratis **Gen Alpha** tanpa menghentikan operasional kasir dan tanpa menghapus data toko.

## 2. Mengelola Langganan, Perpanjang Mandiri & Cetak Nota Lunas (Owner)
- Masuk ke menu **Pengaturan Toko**, gulir ke bagian **Langganan & Masa Aktif Toko**.
- Pilih paket (`Gen Beta` atau `Gen Gamma`) dan siklus bayar lalu klik **Upgrade / Perpanjang via QRIS**. Sisa hari aktif sebelumnya akan terakumulasi otomatis.
- Cetak bukti lunas resmi untuk pembukuan biaya toko melalui tombol **Cetak Nota** pada tabel *Riwayat Nota Lunas Langganan ALPHOS*.

## 3. Membuat Akun Owner & Mengatur Promo 100 Toko (Khusus Superadmin)
- Fitur ini hanya tampil dan hanya dapat dijalankan oleh akun dengan role **`superadmin`**.
- Di **B2B Superadmin Hub**, klik **+ Buat Akun Owner Baru** untuk mengisi Nama Toko, Nama Lengkap Owner, Email, No. Telepon, Username, Password, Paket, dan skema masa aktif (Trial custom hari, 1 Bulan, 1 Tahun, Tanggal Custom, atau Selamanya).
- Klik tombol **Promo 100 Toko: AKTIF / OFF** untuk menyalakan atau mematikan harga promo pembukaan lisensi selamanya secara real-time.
- Klik tombol **Paket** pada baris tenant untuk mengubah paket atau masa aktif akun Owner yang sudah terdaftar.

## 4. Referral Struk Digital (+30 Hari Masa Aktif Gratis)
- Setiap struk digital (`/receipt/[invoice]`) menampilkan blok referral toko di bagian bawah.
- Pemilik toko lain yang mendaftar lewat tautan referral tersebut dan mengaktifkan paket berbayar akan otomatis memberi tambahan **+30 hari masa aktif gratis** kepada toko pengajak.

## 5. ALPHOS PocketScanner (HP Jadi Scanner Barcode Nirkabel)
- Di layar kasir laptop (`Mode Kasir`), klik **PocketScanner** untuk memunculkan kode pairing 6 digit.
- Buka `/pocket-scanner` di HP, masukkan kode 6 digit, lalu pindai barcode barang menggunakan kamera HP. Barang langsung masuk ke keranjang laptop kasir secara real-time.

## 6. ALPHOS PriceShield (Penjaga Margin & Pembulatan Rupiah)
- Di menu **Produk & Stok**, saat Anda menaikkan *Harga Modal (HPP)* sehingga margin jatuh di bawah 15%, kartu peringatan **ALPHOS PriceShield** otomatis tampil.
- Pilih pembulatan kembalian (**Rp 500** atau **Rp 1.000**) lalu klik **Terapkan Harga Baru** agar harga jual langsung aman dan mudah dikembalikan oleh kasir.
