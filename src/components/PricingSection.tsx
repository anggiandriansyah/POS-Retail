'use client';

import { useEffect, useState } from 'react';
import type { BillingCycle, PlatformPricingConfig } from '../types/pos';
import type { PackageTier } from '../utils/subscriptionStorage';
import {
  DEFAULT_PRICING_CONFIG,
  getRemainingPromoQuota,
  isLifetimePromoAvailable,
  resolveTierPrice,
} from '../utils/subscriptionPricing';
import { formatRupiah } from '../utils/format';

interface PricingSectionProps {
  isEn: boolean;
  onSelectPlan: (tier: PackageTier, cycle: BillingCycle, config: PlatformPricingConfig) => void;
}

export default function PricingSection({ isEn, onSelectPlan }: PricingSectionProps) {
  const [cycle, setCycle] = useState<Exclude<BillingCycle, 'free'>>('yearly');
  const [config, setConfig] = useState<PlatformPricingConfig>(DEFAULT_PRICING_CONFIG);

  useEffect(() => {
    let active = true;
    fetch('/api/pricing/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.config) {
          setConfig(json.config as PlatformPricingConfig);
        }
      })
      .catch(() => {
        // Fallback to DEFAULT_PRICING_CONFIG silently
      });
    return () => {
      active = false;
    };
  }, []);

  const promoAvailable = isLifetimePromoAvailable(config);
  const remainingQuota = getRemainingPromoQuota(config);
  const quotaPct = Math.min(
    100,
    Math.round((config.lifetime_promo_claimed / Math.max(1, config.lifetime_promo_quota)) * 100)
  );

  const betaPrice = resolveTierPrice('gen_beta', cycle, config);
  const gammaPrice = resolveTierPrice('gen_gamma', cycle, config);

  const yearlyBetaSavings = resolveTierPrice('gen_beta', 'yearly', config).savingsPercent ?? 37;

  return (
    <section id="paket" className="landing-section">
      <div className="landing-container">
        <div className="pricing-as-intro">
          <div>
            <h2 className="pricing-as-heading">
              {isEn
                ? 'Choose a billing cycle that fits your store cashflow'
                : 'Pilih cara bayar yang cocok dengan putaran kas toko Anda'}
            </h2>
            <p className="pricing-as-lead">
              {isEn
                ? 'Every new store automatically starts with a full 30-day Gen Gamma trial with no upfront charge. After expiry, you still have a 3-day grace period (H+3) before moving safely to Gen Alpha free.'
                : 'Semua toko baru langsung mendapatkan uji coba penuh Gen Gamma selama 30 hari tanpa bayar di muka. Setelah masa aktif habis, Anda masih punya masa tenggang 3 hari (H+3) sebelum akun beralih ke paket gratis Gen Alpha.'}
            </p>
          </div>

          <div
            className="pricing-as-cycle-bar"
            role="tablist"
            aria-label={isEn ? 'Billing cycle' : 'Siklus pembayaran'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={cycle === 'monthly'}
              onClick={() => setCycle('monthly')}
              className={`pricing-as-cycle-tab${cycle === 'monthly' ? ' is-active' : ''}`}
            >
              <span>{isEn ? 'Monthly' : 'Bulanan'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={cycle === 'yearly'}
              onClick={() => setCycle('yearly')}
              className={`pricing-as-cycle-tab${cycle === 'yearly' ? ' is-active' : ''}`}
            >
              <span>{isEn ? 'Yearly' : 'Tahunan'}</span>
              <span className="pricing-as-tab-chip">
                {isEn ? `Save up to ${yearlyBetaSavings}%` : `Hemat s/d ${yearlyBetaSavings}%`}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={cycle === 'lifetime'}
              onClick={() => setCycle('lifetime')}
              className={`pricing-as-cycle-tab${cycle === 'lifetime' ? ' is-active' : ''}`}
            >
              <span>{isEn ? 'Lifetime' : 'Selamanya'}</span>
              <span className="pricing-as-tab-chip">
                {promoAvailable
                  ? isEn
                    ? `First ${config.lifetime_promo_quota} stores`
                    : `${config.lifetime_promo_quota} toko pertama`
                  : isEn
                    ? 'One-time'
                    : 'Sekali bayar'}
              </span>
            </button>
          </div>
        </div>

        {/* Quota & S&K Panel on Lifetime Cycle */}
        {cycle === 'lifetime' && (
          <div className="pricing-as-quota-panel" role="region" aria-live="polite">
            <div className="pricing-as-quota-top">
              <strong>
                {promoAvailable
                  ? isEn
                    ? `Opening promo applies to the first ${config.lifetime_promo_quota} stores`
                    : `Harga promo pembukaan berlaku untuk ${config.lifetime_promo_quota} toko pertama`
                  : isEn
                    ? 'Regular lifetime tariff is active'
                    : config.lifetime_promo_claimed >= config.lifetime_promo_quota
                      ? `Kuota promo ${config.lifetime_promo_quota} pendaftar telah penuh, tarif reguler berlaku`
                      : 'Promo pembukaan sedang nonaktif, tarif reguler berlaku'}
              </strong>
              <span className={`pricing-as-quota-chip${promoAvailable ? '' : ' is-ended'}`}>
                {promoAvailable
                  ? isEn
                    ? `${remainingQuota} of ${config.lifetime_promo_quota} slots left`
                    : `Sisa ${remainingQuota} dari ${config.lifetime_promo_quota} kuota`
                  : isEn
                    ? 'Regular price'
                    : 'Tarif reguler'}
              </span>
            </div>
            {promoAvailable && (
              <div className="pricing-as-quota-track" aria-hidden="true">
                <div className="pricing-as-quota-fill" style={{ width: `${quotaPct}%` }} />
              </div>
            )}
            <details className="pricing-as-snk">
              <summary>
                {isEn ? 'Read lifetime terms & conditions' : 'Baca syarat dan ketentuan harga selamanya'}
              </summary>
              <ul>
                <li>
                  {isEn
                    ? `Promo pricing (${formatRupiah(config.beta_lifetime_promo_price)} Gen Beta and ${formatRupiah(config.gamma_lifetime_promo_price)} Gen Gamma) applies only to the first ${config.lifetime_promo_quota} paid Owner accounts.`
                    : `Harga coret (${formatRupiah(config.beta_lifetime_promo_price)} Gen Beta dan ${formatRupiah(config.gamma_lifetime_promo_price)} Gen Gamma) berlaku khusus untuk ${config.lifetime_promo_quota} akun Owner pertama yang menyelesaikan pembayaran.`}
                </li>
                <li>
                  {isEn
                    ? `Once quota reaches ${config.lifetime_promo_quota}/${config.lifetime_promo_quota} or promo is disabled by Superadmin, pricing automatically reverts to regular rates (${formatRupiah(config.beta_lifetime_price)} Gen Beta and ${formatRupiah(config.gamma_lifetime_price)} Gen Gamma).`
                    : `Saat kuota mencapai ${config.lifetime_promo_quota}/${config.lifetime_promo_quota} atau promo dimatikan oleh Superadmin, halaman ini otomatis menampilkan harga normal (${formatRupiah(config.beta_lifetime_price)} Gen Beta dan ${formatRupiah(config.gamma_lifetime_price)} Gen Gamma).`}
                </li>
                <li>
                  {isEn
                    ? 'Activated lifetime licenses stay active permanently for 1 Owner store account with no recurring monthly or yearly fees.'
                    : 'Toko yang sudah mengaktifkan lisensi selamanya tidak dikenakan tagihan bulanan maupun tahunan, serta tetap mendapat pembaruan fitur sesuai tingkat paketnya.'}
                </li>
              </ul>
            </details>
          </div>
        )}

        {/* Asymmetric 2-Paid-Tier Grid (5fr Beta : 7fr Gamma on desktop) */}
        <div className="pricing-as-grid">
          {/* Gen Beta */}
          <article className="pricing-as-card">
            <div>
              <div className="pricing-as-card-head">
                <div>
                  <h3 className="pricing-as-plan-name">Gen Beta</h3>
                  <p className="pricing-as-plan-aud">
                    {isEn
                      ? 'For single-branch retail stores with daily cashiers and stock.'
                      : 'Untuk toko ritel 1 cabang dengan karyawan kasir dan stok harian.'}
                  </p>
                </div>
                {betaPrice.stampLabel && (
                  <span className={`pricing-as-stamp${betaPrice.savingsPercent ? '' : ' is-plain'}`}>
                    {betaPrice.stampLabel}
                  </span>
                )}
              </div>

              <div className="pricing-as-ticket">
                <div
                  className="pricing-as-strike"
                  style={{ visibility: betaPrice.normalAmount ? 'visible' : 'hidden' }}
                >
                  {isEn ? 'Normal price ' : 'Harga normal '}
                  <del>{betaPrice.normalAmount ? formatRupiah(betaPrice.normalAmount) : 'Rp 0'}</del>
                </div>
                <div className="pricing-as-price-row">
                  <span className="pricing-as-price-num">{formatRupiah(betaPrice.amount)}</span>
                  <span className="pricing-as-price-unit">
                    {isEn ? betaPrice.periodLabelEn : betaPrice.periodLabelId}
                  </span>
                </div>
                <p className="pricing-as-price-note">
                  {cycle === 'yearly'
                    ? isEn
                      ? `Equals ${formatRupiah(Math.round(betaPrice.amount / 12))}/month.`
                      : `Jatuhnya ${formatRupiah(Math.round(betaPrice.amount / 12))} per bulan.`
                    : cycle === 'lifetime' && betaPrice.isPromo
                      ? isEn
                        ? `Opening rate for the first ${config.lifetime_promo_quota} stores.`
                        : `Tarif khusus ${config.lifetime_promo_quota} pendaftar pertama untuk 1 akun toko.`
                      : isEn
                        ? 'Remaining days stack automatically on early renewal.'
                        : 'Sisa hari aktif terakumulasi otomatis saat perpanjang lebih awal.'}
                </p>
              </div>

              <ul className="pricing-as-features">
                <li>{isEn ? 'Hold Bill queue and product variants' : 'Simpan antrean transaksi (Hold Bill) dan varian barang'}</li>
                <li>{isEn ? 'Expiry date alerts and bulk CSV import' : 'Pengingat tanggal kedaluwarsa dan impor barang CSV'}</li>
                <li>{isEn ? 'Member points (100% paid transactions only)' : 'Pencatatan member dan poin belanja (100% transaksi lunas)'}</li>
                <li>{isEn ? '3 physical 58mm receipt themes and local TwinScreen' : '3 tema struk cetak 58mm dan layar pelanggan lokal'}</li>
                <li>{isEn ? 'PocketScanner mobile barcode gun & PriceShield alerts' : 'PocketScanner barcode HP dan penjaga margin PriceShield'}</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onSelectPlan('gen_beta', cycle, config)}
              className="pricing-as-cta-secondary"
            >
              {cycle === 'lifetime' && betaPrice.isPromo
                ? isEn
                  ? 'Claim Gen Beta lifetime promo'
                  : 'Ambil promo selamanya Gen Beta'
                : isEn
                  ? 'Start 30-day trial, then Gen Beta'
                  : 'Mulai uji coba 30 hari, lalu Gen Beta'}
            </button>
          </article>

          {/* Gen Gamma (Focal Point) */}
          <article className="pricing-as-card is-featured">
            <div>
              <div className="pricing-as-card-head">
                <div>
                  <h3 className="pricing-as-plan-name">Gen Gamma</h3>
                  <p className="pricing-as-plan-aud">
                    {isEn
                      ? 'For wholesale, multi-branch outlets, and PIN-protected stock control.'
                      : 'Untuk toko grosir, multi-cabang, dan pengawasan stok ber-PIN.'}
                  </p>
                </div>
                {gammaPrice.stampLabel && (
                  <span className={`pricing-as-stamp${gammaPrice.savingsPercent ? '' : ' is-plain'}`}>
                    {gammaPrice.stampLabel}
                  </span>
                )}
              </div>

              <div className="pricing-as-ticket">
                <div
                  className="pricing-as-strike"
                  style={{ visibility: gammaPrice.normalAmount ? 'visible' : 'hidden' }}
                >
                  {isEn ? 'Normal price ' : 'Harga normal '}
                  <del>{gammaPrice.normalAmount ? formatRupiah(gammaPrice.normalAmount) : 'Rp 0'}</del>
                </div>
                <div className="pricing-as-price-row">
                  <span className="pricing-as-price-num">{formatRupiah(gammaPrice.amount)}</span>
                  <span className="pricing-as-price-unit">
                    {isEn ? gammaPrice.periodLabelEn : gammaPrice.periodLabelId}
                  </span>
                </div>
                <p className="pricing-as-price-note">
                  {cycle === 'yearly'
                    ? isEn
                      ? `Equals ${formatRupiah(Math.round(gammaPrice.amount / 12))}/month.`
                      : `Jatuhnya ${formatRupiah(Math.round(gammaPrice.amount / 12))} per bulan.`
                    : cycle === 'lifetime' && gammaPrice.isPromo
                      ? isEn
                        ? `Opening rate for the first ${config.lifetime_promo_quota} stores, active permanently.`
                        : `Tarif khusus ${config.lifetime_promo_quota} pendaftar pertama, aktif permanen tanpa tagihan lagi.`
                      : isEn
                        ? 'All Gen Beta modules plus multi-branch and dynamic QRIS.'
                        : 'Seluruh modul Gen Beta ditambah pengawasan cabang dan QRIS dinamis.'}
                </p>
              </div>

              <ul className="pricing-as-features is-two-col">
                <li>{isEn ? 'Everything included in Gen Beta' : 'Semua fitur yang ada di paket Gen Beta'}</li>
                <li>{isEn ? 'Dynamic per-transaction QRIS via Midtrans' : 'QRIS dinamis per nominal belanja via Midtrans'}</li>
                <li>{isEn ? 'Wholesale tiers, multi-unit, and supplier PO' : 'Harga grosir bertingkat, multi-satuan, dan PO supplier'}</li>
                <li>{isEn ? 'PIN-protected Stock Opname and void/returns' : 'Stock Opname fisik dan retur/batal struk wajib PIN Owner'}</li>
                <li>{isEn ? 'Multi-branch management & stock transfer' : 'Kelola beberapa cabang dan mutasi stok antar toko'}</li>
                <li>{isEn ? 'Wireless TwinScreen across tablets/phones' : 'Layar pelanggan nirkabel (TwinScreen) lintas tablet/HP'}</li>
                <li>{isEn ? 'StockIQ dead-stock & StaffTrust audit' : 'Analitik barang mati (StockIQ) dan audit aktivitas kasir'}</li>
                <li>{isEn ? 'Net profit report after operational expenses' : 'Laporan laba bersih setelah biaya operasional toko'}</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onSelectPlan('gen_gamma', cycle, config)}
              className="pricing-as-cta-primary"
            >
              {cycle === 'lifetime' && gammaPrice.isPromo
                ? isEn
                  ? 'Claim Gen Gamma lifetime promo'
                  : 'Ambil promo selamanya Gen Gamma'
                : isEn
                  ? 'Start 30-day Gen Gamma trial free'
                  : 'Mulai uji coba Gen Gamma 30 hari gratis'}
            </button>
          </article>
        </div>

        {/* Horizontal Safety-Net Band: Gen Alpha (Rp 0) */}
        <aside className="pricing-as-safety-band">
          <div className="pricing-as-safety-copy">
            <h3>
              {isEn
                ? 'Cashier safety net: Gen Alpha (Rp 0 forever)'
                : 'Jaring pengaman kasir: Gen Alpha (Rp 0 selamanya)'}
            </h3>
            <p>
              {isEn
                ? 'If your 30-day trial or 3-day grace period (H+3) passes before you renew, your cashier is never locked out. Your account switches safely to Gen Alpha (cash checkout, 58mm Bluetooth receipts, and core inventory) while all your member, variant, and branch data stays intact until you upgrade again.'
                : 'Kalau masa uji coba 30 hari atau masa tenggang 3 hari (H+3) lewat dan Anda belum sempat memperpanjang, kasir toko tidak akan dikunci. Akun otomatis kembali ke paket dasar Gen Alpha (transaksi tunai, cetak struk Bluetooth 58mm standar, dan stok dasar), sementara data member, varian, maupun cabang Anda tetap tersimpan utuh hingga Anda siap mengaktifkan paket kembali.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectPlan('gen_alpha', 'free', config)}
            className="pricing-as-cta-secondary pricing-as-safety-btn"
          >
            {isEn ? 'Use Gen Alpha free only' : 'Pakai Gen Alpha gratis saja'}
          </button>
        </aside>
      </div>
    </section>
  );
}
