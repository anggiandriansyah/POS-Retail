# 📜 DRAFT SYARAT & KETENTUAN LAYANAN (TERMS OF SERVICE)
## ALPHOS SMART RETAIL OPERATING SYSTEM
### PT ALPHAGEN ECOSYSTEM

> **Versi Dokumen:** v1.0.0 (Draft Resmi)  
> **Tanggal Efektif:** 30 November 2026  
> **Entitas Hukum Penyelenggara:** PT AlphaGen Ecosystem  
> **Kontak Hukum & Layanan:** `alphagen.ecosystem@gmail.com` | `alphos.helpdesk@gmail.com`  

---

Selamat datang di **ALPHOS Smart Retail OS** ("ALPHOS" / "Layanan"), platform Point of Sale (POS) dan manajemen inventaris ritel berbasis cloud yang dikembangkan dan dioperasikan oleh **PT AlphaGen Ecosystem** ("Kami", "Perusahaan").

Mohon membaca Syarat dan Ketentuan Layanan ini ("Ketentuan") dengan seksama sebelum Anda mendaftar, mengakses, atau menggunakan Layanan ALPHOS. Dengan mencentang kotak persetujuan *"Saya telah membaca dan menyetujui Syarat & Ketentuan serta Kebijakan Privasi ALPHOS by AlphaGen"* saat pendaftaran atau dengan tetap menggunakan Layanan Kami, Anda menyatakan bahwa Anda telah membaca, memahami, dan mengikatkan diri secara hukum pada Ketentuan ini.

Jika Anda tidak menyetujui sebagian atau seluruh Ketentuan ini, Anda tidak diperkenankan mengakses atau menggunakan Layanan ALPHOS.

---

### 1. DEFINISI & KETENTUAN UMUM

1. **Layanan ALPHOS:** Perangkat lunak berbasis SaaS (*Software-as-a-Service*) yang mencakup aplikasi Web POS, aplikasi Mobile POS, database cloud terisolasi, manajemen transaksi, inventaris, rekapitulasi shift kasir, dan analitik toko.
2. **Pengguna / Merchant ("Anda"):** Pemilik usaha retail, pengelola toko, perorangan, atau badan usaha yang sah menurut hukum Republik Indonesia yang mendaftarkan tokonya di platform ALPHOS.
3. **Akun Owner:** Akun dengan hak akses tertinggi yang bertanggung jawab penuh atas konfigurasi toko, paket langganan, manajemen staf, data keuangan, dan pengaturan harga.
4. **Akun Kasir / Staf:** Akun operasional turunan yang didaftarkan oleh Owner untuk melayani transaksi kasir harian dengan hak akses terbatas (*Role-Based Access Control*).
5. **Payment Gateway:** Mitra resmi pemroses pembayaran digital (Midtrans / Bank Indonesia QRIS) yang terintegrasi secara otomatis untuk memproses transaksi paket langganan ALPHOS.

---

### 2. KELAYAKAN, PENDAFTARAN & KEAMANAN AKUN

1. **Kelayakan:** Pengguna wajib berusia minimal 18 (delapan belas) tahun atau memiliki kewenangan hukum yang sah untuk mewakili badan usaha/toko yang didaftarkan.
2. **Keabsahan Data:** Anda menjamin bahwa seluruh data yang diberikan saat registrasi (Nama Toko, Nama Lengkap, Nomor WhatsApp, Alamat Email, dan Username) adalah akurat, sah, dan terkini.
3. **Single Device Policy:**
   - Demi menjaga integritas data transaksi dan keamanan kas laci toko, **1 (satu) akun pengguna hanya dapat aktif pada 1 (satu) perangkat fisik/browser dalam satu waktu**.
   - Sistem secara otomatis memblokir upaya login paralel pada perangkat lain.
   - Sesi yang tidak memiliki interaksi fisik selama **30 (tiga puluh) menit** akan otomatis dihentikan (*auto-logout*) demi mencegah penyalahgunaan saat kasir ditinggalkan tanpa pengawasan.
4. **Kerahasiaan Kredensial:** Anda bertanggung jawab penuh atas kerahasiaan kata sandi akun Anda. Segala aktivitas transaksi atau modifikasi data yang terjadi di bawah akun Anda dianggap sebagai tindakan sah Anda.

---

### 3. PAKET LANGGANAN & KEBIJAKAN PEMBAYARAN

1. **Model Langganan:**
   ALPHOS menyediakan pilihan paket layanan berlangganan:
   - **Gen Alpha (Rp 0 / Selamanya):** Fitur operasional dasar kasir untuk UMKM pemula.
   - **Gen Beta (Rp 20.000 / Bulan):** Termasuk manajemen stok kritis, peringatan restock, dan ekspor CSV.
   - **Gen Gamma (Rp 30.000 / Bulan):** Fitur lengkap enterprise, multi-kasir, analitik grafik, dan dukungan prioritas.
2. **Proses Pembayaran:**
   - Pembayaran biaya langganan diproses secara otomatis melalui payment gateway resmi berlisensi Bank Indonesia (QRIS Dinamis, Virtual Account Bank).
   - Aktivasi toko berjalan otomatis seketika setelah pembayaran berstatus *settlement*.
3. **Kebijakan Pengembalian Dana (*No-Refund Policy*):**
   - Biaya paket langganan yang telah dibayarkan bersifat **final dan tidak dapat dikembalikan (*non-refundable*)**, kecuali dapat dibuktikan adanya kegagalan sistem teknis fatal dari pihak Kami yang menyebabkan Layanan sama sekali tidak dapat diakses sejak awal periode pembayaran.
4. **Penyesuaian Biaya:**
   Kami berhak mengubah skema harga atau benefit paket langganan dengan pemberitahuan tertulis melalui email atau notifikasi aplikasi minimal 14 (empat belas) hari kalender sebelum tanggal efektif perubahan.

---

### 4. PENGGUNAAN YANG DILARANG (*ACCEPTABLE USE POLICY*)

Pengguna dilarang keras menggunakan Layanan ALPHOS untuk:
1. Memperjualbelikan produk, barang, atau jasa yang melanggar hukum Republik Indonesia, termasuk namun tidak terbatas pada narkotika, zat terlarang, senjata api ilegal, barang selundupan, atau barang hasil curian.
2. Melakukan manipulasi nota, pencucian uang (*money laundering*), faktur palsu, atau penipuan finansial terhadap konsumen.
3. Mencoba meretas, merekayasa balik (*reverse engineer*), mendekompilasi, menyuntikkan kode berbahaya (*malware/SQL Injection*), atau membebani infrastruktur server ALPHOS.
4. Membagikan akun kepada pihak ketiga di luar struktur operasional toko Anda.

Pelanggaran atas ketentuan ini memberikan hak mutlak bagi Kami untuk **membekukan atau menghentikan akun Anda seketika tanpa kewajiban pengembalian sisa biaya langganan** serta melaporkannya kepada pihak berwajib jika diperlukan.

---

### 5. KEPEMILIKAN DATA & PERLINDUNGAN DATA PRIBADI (UU PDP)

1. **Kepemilikan Data Toko:** Seluruh data master produk, barcode, riwayat transaksi, harga modal/jual, dan pelanggan toko Anda adalah **hak milik penuh Anda**. Kami tidak mengklaim kepemilikan atas data bisnis Anda.
2. **Kepatuhan Privasi:** Kami mematuhi amanat **Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)**. Data pribadi (nama, nomor telepon, email) Anda dan pelanggan Anda dilindungi dengan standar enkripsi industri.
3. **Pemanfaatan Data Agregat:** Anda memberikan izin kepada Kami untuk mengolah data transaksi yang telah dianonimkan (*anonymized/aggregated*) semata-mata untuk keperluan peningkatan performa sistem, keamanan jaringan, dan analitik makro.

---

### 6. PEMBATASAN TANGGUNG JAWAB (*LIMITATION OF LIABILITY*)

1. **Penyediaan Layanan "Sebagaimana Adanya":**
   Layanan ALPHOS disediakan atas dasar *"as-is"* dan *"as-available"*. Kami berupaya maksimal menjaga ketersediaan sistem hingga 99% (*SLA Target*), namun Kami tidak menjamin Layanan bebas dari gangguan yang diakibatkan oleh:
   - Gangguan koneksi internet lokal di lokasi toko Anda.
   - Pemadaman listrik, kegagalan perangkat keras (printer kasir/kamera scanner milik Pengguna).
   - Gangguan jaringan pihak ketiga (operator telekomunikasi, server cloud global, atau gateway perbankan).
2. **Batas Kerugian:**
   Dalam batasan maksimal yang diizinkan oleh hukum, PT AlphaGen Ecosystem tidak bertanggung jawab atas:
   - Kerugian keuntungan, kerugian omzet, atau hilangnya data akibat kelalaian operasional staf toko.
   - Kesalahan perhitungan pajak mandiri yang dimasukkan oleh Owner pada menu Pengaturan Toko.
   - Selisih uang fisik laci kasir (*cash discrepancy*) akibat kelalaian manusia (*human error*).

---

### 7. FORCE MAJEURE & PEMELIHARAAN SISTEM

1. **Pemeliharaan (*Maintenance*):** Kami berhak melakukan pemeliharaan berkala atau pembaruan darurat dengan memberikan pemberitahuan terlebih dahulu melalui pengumuman di aplikasi.
2. **Keadaan Kahar (*Force Majeure*):** Kami dibebaskan dari tanggung jawab atas keterlambatan atau kegagalan penyediaan Layanan yang disebabkan oleh bencana alam, kebakaran, perang, huru-hara, kebijakan regulasi darurat pemerintah, atau serangan siber skala nasional di luar kendali wajar Kami.

---

### 8. HUKUM YANG BERLAKU & PENYELESAIAN PERSELISIHAN

Ketentuan ini diatur dan ditafsirkan sesuai dengan hukum **Republik Indonesia**. Segala perselisihan yang timbul dari pelaksanaan Ketentuan ini akan diselesaikan terlebih dahulu melalui musyawarah untuk mufakat. Apabila kesepakatan tidak tercapai dalam waktu 30 (tiga puluh) hari kalender, perselisihan akan diselesaikan melalui yurisdiksi Pengadilan Negeri yang berwenang di wilayah kedudukan hukum PT AlphaGen Ecosystem.

---

### 9. PERUBAHAN SYARAT & KETENTUAN

Kami berhak memperbarui Ketentuan ini sewaktu-waktu. Perubahan material akan diberitahukan melalui notifikasi aplikasi atau email resmi. Penggunaan Layanan yang berkelanjutan setelah berlakunya Ketentuan baru dianggap sebagai persetujuan Anda terhadap perubahan tersebut.

---

### 10. HUBUNGI KAMI

Apabila Anda memiliki pertanyaan, klarifikasi hukum, atau keluhan terkait Syarat dan Ketentuan ini, silakan hubungi saluran resmi Kami:

* **Holding Corporate:** PT AlphaGen Ecosystem
* **Email Perusahaan / Legal:** `alphagen.ecosystem@gmail.com`
* **Email Bantuan & Helpdesk:** `alphos.helpdesk@gmail.com`
* **Website Resmi:** [alphos-smartpos.vercel.app](https://alphos-smartpos.vercel.app)
