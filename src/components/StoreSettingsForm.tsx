'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bell,
  Image as ImageIcon,
  Lock,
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
  const isFreePlan =
    (!profile?.subscription_tier || profile.subscription_tier === 'gen_alpha') &&
    profile?.role !== 'superadmin';

  const [storeName, setStoreName] = useState(settings.store_name);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [footerNote, setFooterNote] = useState(settings.footer_note);
  const [receiptLogoUrl, setReceiptLogoUrl] = useState<string | null>(settings.receipt_logo_url ?? null);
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

            {/* Custom Receipt Logo (Locked on Free Plan / Gen Alpha) */}
            <div className="form-field-full">
              <div className={`receipt-logo-box ${isFreePlan ? 'is-locked' : ''}`}>
                <div className="receipt-logo-box-header">
                  <div>
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      {isFreePlan ? <Lock size={15} /> : <ImageIcon size={15} />}
                      <span>
                        {lang === 'en' ? 'Custom Receipt Logo' : 'Logo Struk Toko (Custom Logo)'}
                      </span>
                      {isFreePlan && (
                        <span className="badge badge-warning">
                          {lang === 'en' ? 'Locked on Gen Alpha (Free)' : 'Terkunci di Paket Free'}
                        </span>
                      )}
                    </strong>
                    <p className="muted-text" style={{ margin: '4px 0 0', fontSize: '0.8rem' }}>
                      {isFreePlan
                        ? lang === 'en'
                          ? 'Upgrade to Gen Beta or Gen Gamma to replace the default ALPHOS thermal logo with your own store logo.'
                          : 'Fitur ganti logo struk dinonaktifkan pada paket Gen Alpha (Gratis). Upgrade ke Gen Beta atau Gen Gamma untuk memasang logo toko Anda.'
                        : lang === 'en'
                          ? `Format: PNG/JPG/WebP • Max file size: ${MAX_RECEIPT_LOGO_MB} MB • Ideal dimensions: ${IDEAL_LOGO_MAX_WIDTH} × ${IDEAL_LOGO_MAX_HEIGHT} px (auto-optimized for 58mm/80mm thermal paper).`
                          : `Format: PNG/JPG/WebP • Maks. ukuran file: ${MAX_RECEIPT_LOGO_MB} MB • Ukuran ideal: ${IDEAL_LOGO_MAX_WIDTH} × ${IDEAL_LOGO_MAX_HEIGHT} px (otomatis disesuaikan untuk struk 58mm/80mm).`}
                    </p>
                  </div>

                  <div className="receipt-logo-actions">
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
              </div>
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
