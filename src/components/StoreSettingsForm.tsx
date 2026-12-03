'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bell,
  Image as ImageIcon,
  KeyRound,
  Lock,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { DEFAULT_STORE_SETTINGS, useStoreSettings } from '../contexts/useStoreSettings';
import { useThemeLang } from '../contexts/useThemeLang';
import { supabase } from '../lib/supabaseClient';
import { isAdminRole, type FeedbackMessage } from '../types/pos';
import { canUseFeature } from '../utils/packageGate';
import AlphosLogo from './AlphosLogo';

interface SupabaseErrorLike {
  code?: unknown;
  message?: unknown;
  status?: unknown;
}

const MAX_RECEIPT_LOGO_MB = 2;
const MAX_RECEIPT_LOGO_BYTES = MAX_RECEIPT_LOGO_MB * 1024 * 1024;
const IDEAL_LOGO_MAX_WIDTH = 384;
const IDEAL_LOGO_MAX_HEIGHT = 120;

function resizeReceiptLogo(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(
        IDEAL_LOGO_MAX_WIDTH / img.width,
        IDEAL_LOGO_MAX_HEIGHT / img.height,
        1
      );
      const targetWidth = Math.max(1, Math.round(img.width * scale));
      const targetHeight = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function isMissingStoreSettingsTableError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const typed = err as SupabaseErrorLike;
  if (typed.code === 'PGRST205' || typed.code === '42P01' || typed.status === 404) {
    return true;
  }
  const msg = typeof typed.message === 'string' ? typed.message.toLowerCase() : '';
  return msg.includes('does not exist') || msg.includes('schema cache') || msg.includes('404');
}

function formatMissingTableMessage(err: SupabaseErrorLike, lang: 'id' | 'en'): string {
  const rawMsg = typeof err.message === 'string' ? err.message.trim() : '';
  const friendly =
    lang === 'en'
      ? 'Store settings table (store_settings) is not available yet. Please apply database migration v1.3.0.'
      : 'Tabel pengaturan toko (store_settings) belum tersedia. Silakan terapkan migrasi database v1.3.0.';
  return rawMsg ? `${friendly} (${rawMsg})` : friendly;
}

function extractErrorMessage(err: unknown, fallback: string, lang: 'id' | 'en'): string {
  if (err instanceof Error) {
    const trimmed = err.message.trim();
    if (
      isMissingStoreSettingsTableError(err) &&
      !trimmed.startsWith('Tabel pengaturan toko') &&
      !trimmed.startsWith('Store settings table')
    ) {
      return formatMissingTableMessage({ message: trimmed }, lang);
    }
    return trimmed || fallback;
  }
  if (typeof err === 'string') {
    return err.trim() || fallback;
  }
  if (typeof err === 'object' && err !== null) {
    if (isMissingStoreSettingsTableError(err)) {
      return formatMissingTableMessage(err as SupabaseErrorLike, lang);
    }
    if ('message' in err) {
      const msg = (err as { message?: unknown }).message;
      if (typeof msg === 'string' && msg.trim()) {
        return msg.trim();
      }
      if (msg !== null && msg !== undefined && typeof msg !== 'object') {
        return String(msg);
      }
    }
  }
  return fallback;
}

export default function StoreSettingsForm() {
  const { profile, user } = useAuth();
  const { settings, loading, error: contextError, refreshStoreSettings } = useStoreSettings();
  const { dict, lang } = useThemeLang();
  const t = dict.settings;

  const isAdmin = isAdminRole(profile?.role);
  const isFreePlan = !canUseFeature(profile, 'custom_receipt_logo');
  const canChooseReceiptTheme = canUseFeature(profile, 'receipt_themes');
  const canUseDynamicQris = canUseFeature(profile, 'dynamic_qris_pos');

  const [storeName, setStoreName] = useState(settings.store_name);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [footerNote, setFooterNote] = useState(settings.footer_note);
  const [receiptLogoUrl, setReceiptLogoUrl] = useState<string | null>(settings.receipt_logo_url ?? null);
  const [receiptTheme, setReceiptTheme] = useState(settings.receipt_theme || 'thermal_classic');
  const [printCashierCopy, setPrintCashierCopy] = useState(Boolean(settings.print_cashier_copy));
  const [ownerPin, setOwnerPin] = useState(settings.owner_pin || '123456');
  const [midtransServerKey, setMidtransServerKey] = useState(settings.midtrans_server_key || '');
  const [midtransClientKey, setMidtransClientKey] = useState(settings.midtrans_client_key || '');
  const [midtransIsProduction, setMidtransIsProduction] = useState(Boolean(settings.midtrans_is_production));
  const [taxEnabled, setTaxEnabled] = useState(settings.tax_enabled);
  const [taxRate, setTaxRate] = useState(String(settings.tax_rate ?? 0));
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [antiFraudDiscountLocked, setAntiFraudDiscountLocked] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const s = localStorage.getItem('alphos_notification_sound');
      if (s !== null) setSoundEnabled(s === 'true');
      const d = localStorage.getItem('alphos_anti_fraud_discount');
      if (d !== null) setAntiFraudDiscountLocked(d === 'true');
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      setStoreName(settings.store_name);
      setAddress(settings.address);
      setPhone(settings.phone);
      setFooterNote(settings.footer_note);
      setReceiptLogoUrl(settings.receipt_logo_url ?? null);
      setReceiptTheme(settings.receipt_theme || 'thermal_classic');
      setPrintCashierCopy(Boolean(settings.print_cashier_copy));
      setOwnerPin(settings.owner_pin || '123456');
      setMidtransServerKey(settings.midtrans_server_key || '');
      setMidtransClientKey(settings.midtrans_client_key || '');
      setMidtransIsProduction(Boolean(settings.midtrans_is_production));
      setTaxEnabled(settings.tax_enabled);
      setTaxRate(String(settings.tax_rate ?? 0));
    }, 0);
    return () => clearTimeout(id);
  }, [settings]);

  if (!isAdmin) {
    return (
      <div className="settings-layout">
        <div className="card">
          <div className="alert alert-error">{t.ownerOnly}</div>
        </div>
      </div>
    );
  }

  function handleResetDefaults() {
    setFeedback(null);
    setStoreName(DEFAULT_STORE_SETTINGS.store_name);
    setAddress(DEFAULT_STORE_SETTINGS.address);
    setPhone(DEFAULT_STORE_SETTINGS.phone);
    setFooterNote(DEFAULT_STORE_SETTINGS.footer_note);
    setReceiptLogoUrl(null);
    setTaxEnabled(DEFAULT_STORE_SETTINGS.tax_enabled);
    setTaxRate(String(DEFAULT_STORE_SETTINGS.tax_rate));
  }

  function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    if (isFreePlan) return;
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({
        type: 'error',
        text: lang === 'en' ? 'Receipt logo must be an image (PNG, JPG, WebP).' : 'Logo struk harus berupa gambar (PNG, JPG, WebP).',
      });
      return;
    }

    if (file.size > MAX_RECEIPT_LOGO_BYTES) {
      setFeedback({
        type: 'error',
        text:
          lang === 'en'
            ? `Maximum receipt logo file size is ${MAX_RECEIPT_LOGO_MB} MB.`
            : `Ukuran file logo struk maksimal ${MAX_RECEIPT_LOGO_MB} MB.`,
      });
      return;
    }

    setFeedback(null);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const rawDataUrl = typeof ev.target?.result === 'string' ? ev.target.result : null;
      if (!rawDataUrl) {
        setReceiptLogoUrl(null);
        return;
      }
      const optimized = await resizeReceiptLogo(rawDataUrl);
      setReceiptLogoUrl(optimized);
    };
    reader.readAsDataURL(file);
  }

  async function handleRefresh() {
    setFeedback(null);
    await refreshStoreSettings();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    if (!isAdmin) {
      setFeedback({ type: 'error', text: t.ownerOnly });
      return;
    }

    const cleanName = storeName.trim();
    if (!cleanName) {
      setFeedback({ type: 'error', text: t.errStoreNameRequired });
      return;
    }

    const rawTax = taxRate.trim();
    const parsedTax = rawTax === '' ? 0 : Number(rawTax);

    if (taxEnabled && (rawTax === '' || !Number.isFinite(parsedTax) || parsedTax < 0 || parsedTax > 100)) {
      setFeedback({ type: 'error', text: t.errTaxRateRange });
      return;
    }
    if (!taxEnabled && rawTax !== '' && (!Number.isFinite(parsedTax) || parsedTax < 0 || parsedTax > 100)) {
      setFeedback({ type: 'error', text: t.errTaxRateRange });
      return;
    }

    const resolvedTaxRate = rawTax === '' ? 0 : Math.round(parsedTax * 100) / 100;

    if (!supabase) {
      setFeedback({ type: 'error', text: dict.supabaseNotConfigured });
      return;
    }

    setSaving(true);
    try {
      const { error: upsertErr } = await supabase
        .from('store_settings')
        .upsert(
          {
            id: 1,
            store_name: cleanName,
            address: address.trim(),
            phone: phone.trim(),
            footer_note: footerNote.trim(),
            receipt_logo_url: isFreePlan ? (settings.receipt_logo_url ?? null) : (receiptLogoUrl || null),
            receipt_theme: canChooseReceiptTheme ? receiptTheme : 'thermal_classic',
            print_cashier_copy: printCashierCopy,
            owner_pin: ownerPin.trim() || '123456',
            midtrans_server_key: canUseDynamicQris ? (midtransServerKey.trim() || null) : (settings.midtrans_server_key ?? null),
            midtrans_client_key: canUseDynamicQris ? (midtransClientKey.trim() || null) : (settings.midtrans_client_key ?? null),
            midtrans_is_production: canUseDynamicQris ? midtransIsProduction : Boolean(settings.midtrans_is_production),
            tax_enabled: taxEnabled,
            tax_rate: resolvedTaxRate,
            updated_by: user?.id ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );

      if (upsertErr) {
        const message = isMissingStoreSettingsTableError(upsertErr)
          ? formatMissingTableMessage(upsertErr, lang)
          : upsertErr.message || t.saveError;
        throw new Error(message);
      }

      await refreshStoreSettings();
      setFeedback({ type: 'success', text: t.saveSuccess });
    } catch (err) {
      const message = extractErrorMessage(err, t.saveError, lang);
      const text = message === t.saveError ? t.saveError : `${t.saveError}: ${message}`;
      setFeedback({ type: 'error', text });
    } finally {
      setSaving(false);
    }
  }

  const previewName = storeName.trim() || DEFAULT_STORE_SETTINGS.store_name;
  const previewAddress = address.trim() || DEFAULT_STORE_SETTINGS.address;
  const previewPhone = phone.trim() || DEFAULT_STORE_SETTINGS.phone;
  const previewFooter = footerNote.trim() || DEFAULT_STORE_SETTINGS.footer_note;

  return (
    <div className="settings-layout">
      {contextError && <div className="alert alert-error">{contextError}</div>}
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <section className="card">
        <div className="section-header">
          <div>
            <h2 style={{ margin: 0 }}>
              <Settings size={18} /> {t.title}
            </h2>
            <p className="muted-text" style={{ margin: '4px 0 0' }}>
              {t.subtitle}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleRefresh}
            disabled={loading || saving}
          >
            <RefreshCw size={14} /> {dict.refresh}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="settings-form">
          <div className="form-grid">
            <label>
              {t.storeNameLabel}
              <input
                type="text"
                className="input"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder={t.storeNamePlaceholder}
                disabled={saving}
                required
              />
            </label>

            <label>
              {t.phoneLabel}
              <input
                type="text"
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t.phonePlaceholder}
                disabled={saving}
              />
            </label>

            <label className="form-field-full">
              {t.addressLabel}
              <textarea
                className="input"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.addressPlaceholder}
                disabled={saving}
              />
            </label>

            <label className="form-field-full">
              {t.footerNoteLabel}
              <textarea
                className="input"
                rows={2}
                value={footerNote}
                onChange={(e) => setFooterNote(e.target.value)}
                placeholder={t.footerNotePlaceholder}
                disabled={saving}
              />
              <div className="disclaimer-chip-row">
                <button
                  type="button"
                  className="chip"
                  disabled={saving}
                  onClick={() =>
                    setFooterNote('Terima kasih atas kunjungan Anda. Barang yang sudah dibeli tidak dapat ditukar/dikembalikan.')
                  }
                >
                  Template Retur Ritel
                </button>
                <button
                  type="button"
                  className="chip"
                  disabled={saving}
                  onClick={() =>
                    setFooterNote('Simpan struk ini sebagai bukti pembayaran yang sah. Komplain maks. 1x24 jam.')
                  }
                >
                  Template Garansi 1x24 Jam
                </button>
              </div>
            </label>
          </div>

          <div className="settings-tax-section" style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {isFreePlan ? <Lock size={16} /> : <ImageIcon size={16} />}
              <span>{lang === 'en' ? 'Custom Receipt Logo' : 'Logo Struk Toko (Custom Logo)'}</span>
              {isFreePlan && (
                <span className="badge badge-warning">
                  {lang === 'en' ? 'Locked on Gen Alpha (Free)' : 'Terkunci di Paket Free'}
                </span>
              )}
            </h3>

            <p className="muted-text" style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.5 }}>
              {isFreePlan
                ? lang === 'en'
                  ? 'Upgrade to Gen Beta or Gen Gamma to replace the default ALPHOS thermal logo with your own store logo.'
                  : 'Fitur ganti logo struk dinonaktifkan pada paket Gen Alpha (Gratis). Upgrade ke Gen Beta atau Gen Gamma untuk memasang logo toko Anda.'
                : lang === 'en'
                  ? 'Upload your store logo to display at the top of thermal & digital receipts.'
                  : 'Unggah logo toko Anda untuk tampil di bagian atas struk thermal & digital.'}
            </p>

            <p className="muted-text" style={{ margin: '4px 0 0', fontSize: '0.78rem', fontWeight: 600 }}>
              {lang === 'en'
                ? `Spec: PNG, JPG, WebP • Max file size: ${MAX_RECEIPT_LOGO_MB} MB • Ideal logo size: ${IDEAL_LOGO_MAX_WIDTH} × ${IDEAL_LOGO_MAX_HEIGHT} px (auto-optimized for 58mm/80mm thermal paper)`
                : `Spesifikasi: PNG, JPG, WebP • Maks. ukuran file: ${MAX_RECEIPT_LOGO_MB} MB • Ukuran ideal logo: ${IDEAL_LOGO_MAX_WIDTH} × ${IDEAL_LOGO_MAX_HEIGHT} px (otomatis disesuaikan untuk struk 58mm/80mm)`}
            </p>

            <div className="receipt-logo-actions" style={{ marginTop: '6px' }}>
              <label
                className={`btn btn-sm ${isFreePlan ? 'btn-outline is-disabled' : 'btn-outline'}`}
                aria-disabled={isFreePlan || saving}
              >
                <Upload size={14} />
                <span>{lang === 'en' ? 'Upload Logo' : 'Pilih Logo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  disabled={isFreePlan || saving}
                  style={{ display: 'none' }}
                />
              </label>
              {!isFreePlan && receiptLogoUrl && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setReceiptLogoUrl(null)}
                  disabled={saving}
                >
                  <Trash2 size={14} />
                  <span>{lang === 'en' ? 'Remove' : 'Hapus'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="settings-tax-section">
            <h3>{t.taxSectionTitle}</h3>

            <label className="settings-toggle-row">
              <div>
                <strong>{t.taxEnabledLabel}</strong>
                <span className="muted-text" style={{ display: 'block', fontSize: '0.8rem' }}>
                  {t.taxEnabledDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={taxEnabled}
                onChange={(e) => setTaxEnabled(e.target.checked)}
                disabled={saving}
              />
            </label>

            <label style={{ maxWidth: '240px' }}>
              {t.taxRateLabel}
              <input
                type="number"
                className="input"
                min={0}
                max={100}
                step="0.01"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                placeholder={t.taxRatePlaceholder}
                disabled={!taxEnabled || saving}
              />
              {!taxEnabled && (
                <span className="muted-text" style={{ fontSize: '0.78rem', fontWeight: 400 }}>
                  {t.taxRateDisabledHint}
                </span>
              )}
            </label>
          </div>

          {/* SPRINT 5: Smart Notification & Audio Sonic Branding Settings */}
          <div className="settings-tax-section" style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Volume2 size={16} /> Smart Notification & Sonic Branding
            </h3>

            <label className="settings-toggle-row">
              <div>
                <strong>Audio Notifikasi Resmi ALPHOS</strong>
                <span className="muted-text" style={{ display: 'block', fontSize: '0.8rem' }}>
                  Putar jingle resmi otomatis saat ada stok menipis atau pengajuan restock kasir.
                </span>
              </div>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => {
                  setSoundEnabled(e.target.checked);
                  localStorage.setItem('alphos_notification_sound', String(e.target.checked));
                }}
              />
            </label>

            <div style={{ marginTop: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  const audio = new Audio('/alphos-official-notification.mp3');
                  audio.play().catch(console.error);
                }}
              >
                <Bell size={16} aria-hidden="true" />
                <span>Uji Coba Suara Jingle Resmi</span>
              </button>
            </div>
          </div>

          {/* SPRINT 5: Anti-Fraud Role-Based Discount Control */}
          {/* SPRINT 12 Epik 10: Tampilan & Format Struk + Salinan Kasir */}
          <div className="settings-tax-section" style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span>Tampilan & Format Struk Fisik</span>
              {!canChooseReceiptTheme && (
                <span className="badge badge-warning">Tema Tambahan di Gen Beta/Gamma</span>
              )}
            </h3>
            <div className="form-grid" style={{ marginTop: '8px' }}>
              <label>
                Pilih Tema Struk Cetak
                <select
                  className="input"
                  value={receiptTheme}
                  onChange={(e) =>
                    setReceiptTheme(
                      e.target.value as 'thermal_classic' | 'wholesale_tabular' | 'eco_slim'
                    )
                  }
                  disabled={!canChooseReceiptTheme || saving}
                >
                  <option value="thermal_classic">Standar Ritel (Default - 2 Baris + QR Tengah)</option>
                  <option value="wholesale_tabular">Faktur Grosir (Tabel Kolom + Info Hemat)</option>
                  <option value="eco_slim">Hemat Kertas (1 Baris Cepat + QR Ringkas)</option>
                </select>
              </label>
            </div>
            <label className="settings-toggle-row" style={{ marginTop: '10px' }}>
              <div>
                <strong>Cetak Otomatis Salinan Kasir</strong>
                <span className="muted-text" style={{ display: 'block', fontSize: '0.8rem' }}>
                  Menyertakan sobekan ringkas *** SALINAN KASIR *** tanpa QR untuk arsip laci saat mencetak struk.
                </span>
              </div>
              <input
                type="checkbox"
                checked={printCashierCopy}
                onChange={(e) => setPrintCashierCopy(e.target.checked)}
                disabled={saving}
              />
            </label>
          </div>

          <div className="settings-tax-section" style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={16} /> Anti-Fraud: Kontrol Diskon Kasir
            </h3>

            <label className="settings-toggle-row">
              <div>
                <strong>Kunci Input Diskon Bebas Kasir (Owner Only)</strong>
                <span className="muted-text" style={{ display: 'block', fontSize: '0.8rem' }}>
                  Hanya akun Owner / Superadmin yang dapat mengetikkan nominal diskon manual. Kasir hanya dapat memilih diskon resmi yang ditentukan toko.
                </span>
              </div>
              <input
                type="checkbox"
                checked={antiFraudDiscountLocked}
                onChange={(e) => {
                  setAntiFraudDiscountLocked(e.target.checked);
                  localStorage.setItem('alphos_anti_fraud_discount', String(e.target.checked));
                }}
              />
            </label>

            <label style={{ maxWidth: '240px', marginTop: '10px', display: 'block' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <KeyRound size={14} /> PIN Otorisasi Owner (Retur / Void)
              </span>
              <input
                type="password"
                className="input"
                maxLength={8}
                value={ownerPin}
                onChange={(e) => setOwnerPin(e.target.value)}
                placeholder="6 digit PIN (default: 123456)"
                disabled={saving}
              />
            </label>
          </div>

          {/* SPRINT 10 Epik 7: BYO Midtrans Core API QRIS Kasir (Gen Gamma) */}
          <div className="settings-tax-section" style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {canUseDynamicQris ? <QrCode size={16} /> : <Lock size={16} />}
              <span>QRIS Dinamis Kasir (Midtrans Core API - Skema A)</span>
              {!canUseDynamicQris && (
                <span className="badge badge-warning">Eksklusif Gen Gamma</span>
              )}
            </h3>
            <p className="muted-text" style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.5 }}>
              {canUseDynamicQris
                ? 'Masukkan kredensial Midtrans milik toko Anda agar uang QRIS kasir langsung masuk ke rekening toko dengan verifikasi LUNAS otomatis.'
                : 'Upgrade ke Gen Gamma (Rp 30.000/bln) untuk mengaktifkan QRIS Dinamis anti-screenshot palsu di meja kasir.'}
            </p>
            <div className="form-grid" style={{ marginTop: '10px' }}>
              <label>
                Midtrans Server Key
                <input
                  type="password"
                  className="input"
                  value={midtransServerKey}
                  onChange={(e) => setMidtransServerKey(e.target.value)}
                  placeholder="Mid-server-... atau SB-Mid-server-..."
                  disabled={!canUseDynamicQris || saving}
                />
              </label>
              <label>
                Midtrans Client Key
                <input
                  type="text"
                  className="input"
                  value={midtransClientKey}
                  onChange={(e) => setMidtransClientKey(e.target.value)}
                  placeholder="Mid-client-... atau SB-Mid-client-..."
                  disabled={!canUseDynamicQris || saving}
                />
              </label>
            </div>
            <label className="settings-toggle-row" style={{ marginTop: '8px' }}>
              <div>
                <strong>Mode Production (Uang Asli)</strong>
                <span className="muted-text" style={{ display: 'block', fontSize: '0.78rem' }}>
                  Nonaktifkan jika masih menggunakan kunci Sandbox Midtrans untuk uji coba.
                </span>
              </div>
              <input
                type="checkbox"
                checked={midtransIsProduction}
                onChange={(e) => setMidtransIsProduction(e.target.checked)}
                disabled={!canUseDynamicQris || saving}
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} />
              <span>{saving ? t.savingBtn : t.saveBtn}</span>
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResetDefaults}
              disabled={saving}
            >
              <RotateCcw size={15} />
              <span>{t.resetDefaultBtn}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h3 style={{ marginTop: 0 }}>{t.previewTitle}</h3>
        <div className="receipt-paper">
          <div className="receipt-header">
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.35rem' }}>
              {!isFreePlan && receiptLogoUrl ? (
                <img
                  src={receiptLogoUrl}
                  alt={previewName}
                  className="receipt-custom-logo"
                  width={160}
                  height={48}
                />
              ) : (
                <AlphosLogo variant="thermal" width={160} height={34} />
              )}
            </div>
            <h3>{previewName}</h3>
            <p>{previewAddress}</p>
            <p>
              {dict.receipt.phonePrefix}: {previewPhone}
            </p>
          </div>
          <div className="receipt-divider" />
          <p className="receipt-footer">{previewFooter}</p>
          {isFreePlan && <p className="receipt-watermark">Powered by ALPHOS Smart POS</p>}
        </div>
      </section>
    </div>
  );
}
