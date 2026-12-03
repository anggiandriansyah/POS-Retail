# Sprint 13 Backlog: ALPHOS Smart Retail OS (`v1.12.0`)

**Target Rilis:** `v1.12.0` (`develop` -> DEV -> PROD)  
**Aturan Bisnis Wajib:** 100% transaksi lunas, **tanpa fitur kasbon, hutang, atau piutang**.  
**Migrasi Database:** `supabase/migrations/v2_1_0_sprint13_subscriptions_blue_ocean.sql`

## Daftar 10 Epik Sprint 13 (Epik 11 Blind Shift Count Dibatalkan)

1. **Epik 1 (UI Paket Anti-Slop 3 Siklus):** Pembaruan halaman paket di `PricingSection.tsx` & `LandingPage.tsx` (Bulanan / Tahunan / Selamanya), tata letak asimetris 2 paket berbayar (`5fr : 7fr`), cap tinta faktur (`Lebih hemat 37% / 31%`), harga coret kuota 100 toko, S&K, serta sabuk jaring pengaman `Gen Alpha`.
2. **Epik 2 (Mesin Kuota 100 Toko & Saklar Promo Superadmin):** Tabel `platform_pricing_config` + saklar ON/OFF di `SuperadminHub.tsx`. Otomatis kembali ke tarif reguler (`Rp 399.000` Beta & `Rp 599.000` Gamma) saat kuota `100/100` atau dinonaktifkan Superadmin, ditegakkan di UI dan server `/api/payment/midtrans/snap`.
3. **Epik 3 (Reverse Trial 30 Hari & Masa Tenggang `H+3`):** Mesin siklus hidup di `packageGate.ts` (30 hari uji coba penuh `Gen Gamma`, masa tenggang `H+3`, dan *soft-downgrade* aman ke `Gen Alpha` tanpa mengunci kasir maupun menghapus data lama).
4. **Epik 4 (Buat Akun Owner Langsung dari Superadmin):** Form lengkap `+ Buat Akun Owner Baru` di `SuperadminHub.tsx` (Nama Toko, Nama Lengkap, Email, No. Telepon, Username, Password, Konfirmasi Password, Paket, dan Masa Aktif bebas) dengan validasi ketat eksklusif `superadmin` (UI guard, server JWT + `profiles.role === 'superadmin'` HTTP 403, dan RLS/RPC Supabase).
5. **Epik 5 (Panel Langganan & Perpanjang Mandiri Owner):** Panel `OwnerSubscriptionPanel.tsx` di Pengaturan Toko + `SubscriptionBanner.tsx` pengingat `H-7 / H-3 / H-1 / H+3` dengan akumulasi sisa hari aktif (*pre-paid stacking*).
6. **Epik 6 (Sinkronisasi Tenant Asli & Edit Masa Aktif):** Mengganti `INITIAL_MERCHANTS` statis di `SuperadminHub.tsx` dengan akun `owner` nyata dari Supabase `profiles` + modal edit paket & masa aktif (`SuperadminEditTenantModal.tsx`).
7. **Epik 7 (Nota Bukti Lunas Langganan ALPHOS):** Tabel `subscription_invoices`, tombol cetak bukti lunas langganan untuk Owner, dan perhitungan MRR nyata di B2B Superadmin Hub.
8. **Epik 8 (ALPHOS E-Receipt Referral +30 Hari):** Blok referral toko di bagian bawah Struk Digital (`/receipt/[invoice]`) + bonus otomatis `+30 hari` masa aktif bagi toko pengajak via RPC `award_referral_bonus`.
9. **Epik 9 (ALPHOS PocketScanner):** Halaman `/pocket-scanner` & listener Realtime di `PosCashier.tsx` yang menyulap kamera HP menjadi pistol barcode nirkabel ke layar kasir laptop lewat kode pairing 6 digit (`Gen Beta+`).
10. **Epik 10 (ALPHOS PriceShield):** Deteksi margin tergerus di `InventoryManager.tsx` saat harga beli naik + kalkulator pembulatan kembalian Rupiah (`Rp 500` / `Rp 1.000`) + 1-klik terapkan harga baru (`Gen Beta+`).
