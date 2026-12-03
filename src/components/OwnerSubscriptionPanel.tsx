'use client';

import { useEffect, useState } from 'react';
import type { BillingCycle, PlatformPricingConfig, Profile, SubscriptionInvoice } from '../types/pos';
import {
  DEFAULT_PRICING_CONFIG,
  isLifetimePromoAvailable,
  resolveTierPrice,
  type PaidTier,
} from '../utils/subscriptionPricing';
import { evaluateSubscriptionLifecycle } from '../utils/packageGate';
import { formatDateTime, formatRupiah } from '../utils/format';
import { supabase } from '../lib/supabaseClient';
import { Check, Copy, CreditCard, Gift, Printer } from 'lucide-react';

interface OwnerSubscriptionPanelProps {
  profile: Profile | null;
  storeName: string;
}

function buildUpgradeOrderId(): string {
  return `UPG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
}

export default function OwnerSubscriptionPanel({ profile, storeName }: OwnerSubscriptionPanelProps) {
  const [config, setConfig] = useState<PlatformPricingConfig>(DEFAULT_PRICING_CONFIG);
  const [selectedTier, setSelectedTier] = useState<PaidTier>('gen_gamma');
  const [selectedCycle, setSelectedCycle] = useState<Exclude<BillingCycle, 'free'>>('yearly');
  const [invoices, setInvoices] = useState<SubscriptionInvoice[]>([]);
  const [referralCount, setReferralCount] = useState(0);
  const [copiedRef, setCopiedRef] = useState(false);
  const [paying, setPaying] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const lifecycle = evaluateSubscriptionLifecycle(profile);
  const resolved = resolveTierPrice(selectedTier, selectedCycle, config);
  const promoAvailable = isLifetimePromoAvailable(config);
  const referralCode =
    profile?.referral_code ||
    (profile?.id ? `REF-${profile.id.replace(/-/g, '').slice(0, 8).toUpperCase()}` : 'REF-ALPHOS');

  useEffect(() => {
    let active = true;
    fetch('/api/pricing/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.config) setConfig(json.config as PlatformPricingConfig);
      })
      .catch(() => {});

    if (supabase && profile?.id) {
      void supabase
        .from('subscription_invoices')
        .select('*')
        .eq('owner_id', profile.id)
        .order('paid_at', { ascending: false })
        .limit(20)
        .then(({ data }) => {
          if (active && data) setInvoices(data as SubscriptionInvoice[]);
        });

      void supabase
        .from('referral_rewards')
        .select('id', { count: 'exact', head: true })
        .eq('referrer_owner_id', profile.id)
        .then(({ count }) => {
          if (active && typeof count === 'number') setReferralCount(count);
        });
    }

    return () => {
      active = false;
    };
  }, [profile?.id]);

  async function handleStartUpgrade() {
    if (!profile?.email) {
      setFeedback('Email akun belum tersedia untuk membuat sesi pembayaran.');
      return;
    }
    setPaying(true);
    setFeedback(null);
    try {
      const orderId = buildUpgradeOrderId();
      if (supabase) {
        await supabase.from('subscription_registrations').insert({
          full_name: profile.full_name,
          store_name: storeName || profile.store_name || 'Toko ALPHOS',
          email: profile.email,
          phone: profile.phone || '081200000000',
          username: profile.username || profile.email.split('@')[0],
          package_tier: selectedTier,
          billing_cycle: selectedCycle,
          amount: resolved.amount,
          payment_method: 'midtrans_snap',
          status: 'PENDING_APPROVAL',
          verification_token: orderId,
          is_verified: false,
          terms_accepted: true,
          terms_version: 'v1.12.0',
          terms_accepted_at: new Date().toISOString(),
        });
      }

      const res = await fetch('/api/payment/midtrans/snap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          grossAmount: resolved.amount,
          packageTier: selectedTier,
          billingCycle: selectedCycle,
          customerName: profile.full_name,
          email: profile.email,
          phone: profile.phone || undefined,
          finishUrl: `${window.location.origin}/login`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.redirectUrl) {
        throw new Error(data.error || 'Gagal membuat sesi pembayaran Midtrans.');
      }
      window.location.assign(data.redirectUrl);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal memulai pembayaran.');
    } finally {
      setPaying(false);
    }
  }

  function handleCopyReferral() {
    const url = `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2500);
  }

  function handlePrintInvoice(inv: SubscriptionInvoice) {
    const win = window.open('', '_blank', 'width=520,height=680');
    if (!win) return;
    win.document.write(`
      <!doctype html>
      <html lang="id"><head><title>Nota Langganan ${inv.invoice_no}</title>
      <style>
        body { font-family: system-ui, sans-serif; padding: 28px; color: #0f172a; }
        .box { border: 1px solid #cbd5e1; border-radius: 12px; padding: 20px; }
        .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #cbd5e1; }
        .total { font-size: 1.25rem; font-weight: 800; margin-top: 12px; display: flex; justify-content: space-between; }
      </style></head>
      <body>
        <div class="box">
          <h2>Bukti Lunas Langganan ALPHOS</h2>
          <p>PT AlphaGen Ecosystem</p>
          <div class="row"><span>No. Nota</span><strong>${inv.invoice_no}</strong></div>
          <div class="row"><span>Nama Toko</span><strong>${inv.store_name}</strong></div>
          <div class="row"><span>Paket</span><strong>${inv.package_tier.toUpperCase()} (${inv.billing_cycle})</strong></div>
          <div class="row"><span>Tanggal Bayar</span><strong>${formatDateTime(inv.paid_at)}</strong></div>
          <div class="row"><span>Berlaku Hingga</span><strong>${inv.period_end ? formatDateTime(inv.period_end) : 'Aktif Selamanya'}</strong></div>
          <div class="total"><span>Total Lunas</span><span>${formatRupiah(inv.amount)}</span></div>
        </div>
        <script>window.print();</script>
      </body></html>
    `);
    win.document.close();
  }

  return (
    <section className="card" style={{ marginTop: '20px' }} id="langganan-toko">
      <div className="section-head" style={{ marginBottom: '14px' }}>
        <div>
          <h3 style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <CreditCard size={18} aria-hidden="true" />
            <span>Langganan & Masa Aktif Toko</span>
          </h3>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.85rem' }}>
            Perpanjang sebelum jatuh tempo otomatis mengakumulasi sisa hari aktif (sisa hari tidak hangus).
          </p>
        </div>
        <span className="badge badge-success">
          {lifecycle.effectiveTier.toUpperCase()} ({lifecycle.state})
        </span>
      </div>

      {/* Current Lifecycle Summary */}
      <div className="owner-sub-status-box">
        <div>
          <strong>Status saat ini:</strong>{' '}
          {lifecycle.state === 'lifetime'
            ? 'Aktif selamanya tanpa tagihan rutin.'
            : lifecycle.state === 'trial'
              ? `Uji coba 30 hari aktif, sisa ${lifecycle.daysRemaining ?? 0} hari.`
              : lifecycle.state === 'grace'
                ? `Masa tenggang H+3 (tersisa ${lifecycle.graceDaysRemaining ?? 1} hari sebelum turun aman ke Gen Alpha).`
                : lifecycle.state === 'active'
                  ? lifecycle.daysRemaining !== null
                    ? `Aktif, sisa ${lifecycle.daysRemaining} hari.`
                    : 'Aktif.'
                  : lifecycle.isDowngradedToAlpha
                    ? 'Beralih aman ke paket gratis Gen Alpha. Data lama Anda tetap tersimpan utuh.'
                    : 'Paket dasar gratis Gen Alpha.'}
        </div>
        {lifecycle.expiresAtIso && lifecycle.state !== 'lifetime' && (
          <div className="muted" style={{ fontSize: '0.82rem' }}>
            Jatuh tempo: {formatDateTime(lifecycle.expiresAtIso)}
          </div>
        )}
      </div>

      {/* Self-serve Upgrade / Renewal Selector */}
      <div className="owner-sub-upgrade-grid">
        <div className="field">
          <label htmlFor="ownerUpTier">Pilih paket</label>
          <select
            id="ownerUpTier"
            className="input"
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value as PaidTier)}
          >
            <option value="gen_beta">Gen Beta (Pro ritel 1 cabang)</option>
            <option value="gen_gamma">Gen Gamma (Enterprise multi-cabang)</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="ownerUpCycle">Siklus pembayaran</label>
          <select
            id="ownerUpCycle"
            className="input"
            value={selectedCycle}
            onChange={(e) => setSelectedCycle(e.target.value as Exclude<BillingCycle, 'free'>)}
          >
            <option value="monthly">Bulanan (30 hari)</option>
            <option value="yearly">Tahunan (365 hari, lebih hemat)</option>
            <option value="lifetime">
              Selamanya ({promoAvailable ? 'Harga promo 100 toko pertama' : 'Tarif reguler'})
            </option>
          </select>
        </div>

        <div className="owner-sub-checkout-col">
          <div style={{ fontSize: '0.82rem' }} className="muted">
            Total bayar ({resolved.stampLabel || 'Bulanan'}):
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
            {formatRupiah(resolved.amount)}{' '}
            <span className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
              {resolved.periodLabelId}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={paying}
            onClick={handleStartUpgrade}
            style={{ marginTop: '8px', width: '100%' }}
          >
            {paying ? 'Menyiapkan pembayaran...' : 'Upgrade / Perpanjang via QRIS'}
          </button>
        </div>
      </div>

      {feedback && (
        <div className="alert alert-danger" style={{ marginTop: '12px' }}>
          {feedback}
        </div>
      )}

      {/* Epik 8: Store Referral Box */}
      <div className="owner-sub-referral-box">
        <div>
          <div style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Gift size={16} aria-hidden="true" />
            <span>Kode Referral Struk Digital (+30 hari masa aktif gratis)</span>
          </div>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.82rem' }}>
            Tampil otomatis di bagian bawah struk digital toko Anda. Bonus terkumpul: <strong>{referralCount} toko ({referralCount * 30} hari)</strong>.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <code className="owner-ref-code">{referralCode}</code>
          <button type="button" className="btn btn-outline" onClick={handleCopyReferral}>
            {copiedRef ? <Check size={14} /> : <Copy size={14} />}
            <span>{copiedRef ? 'Tautan disalin' : 'Salin tautan'}</span>
          </button>
        </div>
      </div>

      {/* Epik 7: Official Paid Subscription Invoices */}
      <div style={{ marginTop: '18px' }}>
        <h4 style={{ margin: '0 0 8px', fontSize: '0.92rem' }}>Riwayat Nota Lunas Langganan ALPHOS</h4>
        {invoices.length === 0 ? (
          <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
            Belum ada riwayat pembayaran langganan. Nota lunas otomatis tercatat di sini setelah transaksi berhasil.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>No. Nota</th>
                  <th>Paket</th>
                  <th>Tanggal Bayar</th>
                  <th>Nominal</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td><code>{inv.invoice_no}</code></td>
                    <td>{inv.package_tier.toUpperCase()} ({inv.billing_cycle})</td>
                    <td>{formatDateTime(inv.paid_at)}</td>
                    <td><strong>{formatRupiah(inv.amount)}</strong></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                        onClick={() => handlePrintInvoice(inv)}
                      >
                        <Printer size={13} aria-hidden="true" />
                        <span>Cetak Nota</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
