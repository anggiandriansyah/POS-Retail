'use client';

import { useState } from 'react';
import {
  Download,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Laptop,
  Smartphone,
  Apple,
} from 'lucide-react';
import { APP_VERSION } from '../utils/format';

interface SoftwareUpdatesViewProps {
  onClose?: () => void;
  isModal?: boolean;
}

export function SoftwareUpdatesView({ onClose, isModal = false }: SoftwareUpdatesViewProps) {
  const [checking, setChecking] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [installStatus, setInstallStatus] = useState<'idle' | 'downloading' | 'verifying' | 'ready'>('idle');
  const [autoCheck, setAutoCheck] = useState(true);
  const [silentUpdate, setSilentUpdate] = useState(true);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [targetVersion] = useState('v1.8.0');

  // Simulated platform detection
  const detectedPlatform = typeof window !== 'undefined' && navigator.userAgent.includes('Mac')
    ? 'macOS (Apple Silicon / Intel)'
    : typeof window !== 'undefined' && /Android|iPhone|iPad/i.test(navigator.userAgent)
      ? 'Mobile POS Client'
      : 'Windows 64-bit';

  const handleCheckUpdates = () => {
    setChecking(true);
    setInstallStatus('idle');
    setDownloadProgress(0);

    setTimeout(() => {
      setChecking(false);
      setUpdateAvailable(true);
    }, 900);
  };

  const handleStartUpdate = () => {
    setInstallStatus('downloading');
    setDownloadProgress(15);

    const interval = setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setInstallStatus('verifying');
          setTimeout(() => {
            setInstallStatus('ready');
          }, 1200);
          return 100;
        }
        return prev + 25;
      });
    }, 400);
  };

  const handleApplyUpdate = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <div className={`software-updates-container ${isModal ? 'as-modal' : ''}`}>
      {/* Header Bar */}
      <div className="updates-header">
        <div>
          <h1 className="updates-title">Software Updates</h1>
          <p className="updates-subtitle">
            Pembaruan sistem otomatis untuk aplikasi terpasang (Desktop Windows, macOS, dan Mobile POS).
          </p>
        </div>
        {isModal && onClose && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Tutup
          </button>
        )}
      </div>

      {/* Main Status & Action Card (VoltGuard Style) */}
      <div className="updates-card updates-main-card">
        <div className="updates-meta-row">
          <div>
            <div className="updates-app-name">
              <span>ALPHOS {detectedPlatform}</span>
              <span className="updates-version-badge">v{APP_VERSION} (Build 2026.11)</span>
            </div>
            <div className="updates-status-text">
              {updateAvailable ? (
                <span className="text-warning" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={16} />
                  Pembaruan baru tersedia: <strong>{targetVersion}</strong> (Dirilis hari ini)
                </span>
              ) : (
                <span className="text-success" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={16} />
                  Sistem Anda menggunakan versi terbaru (v{APP_VERSION}).
                </span>
              )}
            </div>
          </div>

          <div className="updates-platform-icon">
            {detectedPlatform.includes('Mac') ? (
              <Apple size={28} />
            ) : detectedPlatform.includes('Mobile') ? (
              <Smartphone size={28} />
            ) : (
              <Laptop size={28} />
            )}
          </div>
        </div>

        {/* 2-Step Process Indicator */}
        <div className="updates-steps-grid">
          {/* Step 1: Download Package */}
          <div className={`step-box ${installStatus === 'downloading' ? 'active' : downloadProgress === 100 ? 'done' : ''}`}>
            <div className="step-header">
              <span className="step-label">1. Download Package</span>
              <span className="step-percent">{downloadProgress}%</span>
            </div>
            <div className="step-progress-bar">
              <div
                className="step-progress-fill"
                style={{ width: `${downloadProgress}%` }}
              />
            </div>
          </div>

          {/* Step 2: Verify & Install */}
          <div className={`step-box ${installStatus === 'verifying' ? 'active' : installStatus === 'ready' ? 'done' : ''}`}>
            <div className="step-header">
              <span className="step-label">2. Verify & Install</span>
              <span className={`step-badge badge-${installStatus === 'ready' ? 'success' : installStatus === 'verifying' ? 'warning' : 'neutral'}`}>
                {installStatus === 'ready'
                  ? 'Siap Diterapkan'
                  : installStatus === 'verifying'
                    ? 'Memverifikasi...'
                    : installStatus === 'downloading'
                      ? 'Menunggu...'
                      : 'Waiting'}
              </span>
            </div>
            <div className="step-progress-bar">
              <div
                className="step-progress-fill"
                style={{
                  width: installStatus === 'ready' ? '100%' : installStatus === 'verifying' ? '60%' : '0%',
                  backgroundColor: installStatus === 'ready' ? 'var(--price-emerald)' : 'var(--primary)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Preferences / Toggles */}
        <div className="updates-toggles">
          <label className="updates-checkbox-label">
            <input
              type="checkbox"
              checked={autoCheck}
              onChange={(e) => setAutoCheck(e.target.checked)}
            />
            <span>Automatically check for updates in background (startup & every 4 hours)</span>
          </label>
          <label className="updates-checkbox-label">
            <input
              type="checkbox"
              checked={silentUpdate}
              onChange={(e) => setSilentUpdate(e.target.checked)}
            />
            <span>Automatically download and apply updates silently without opening installer</span>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="updates-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleCheckUpdates}
            disabled={checking || installStatus === 'downloading'}
          >
            <RefreshCw size={16} className={checking ? 'spin' : ''} />
            <span>{checking ? 'Memeriksa ke Server...' : 'Check for Updates'}</span>
          </button>

          {installStatus === 'ready' ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleApplyUpdate}
            >
              <CheckCircle2 size={16} />
              <span>Apply & Restart App Now</span>
            </button>
          ) : updateAvailable ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleStartUpdate}
              disabled={installStatus === 'downloading'}
            >
              <Download size={16} />
              <span>{installStatus === 'downloading' ? 'Mengunduh Pembaruan...' : 'Update Silently Now'}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Release Notes Card */}
      <div className="updates-card updates-notes-card">
        <h3 className="notes-card-title">Release Notes</h3>
        <div className="notes-version-header">
          <strong>ALPHOS v{APP_VERSION} (Build 2026.11)</strong>
          <span className="text-muted">• Resmi Rilis Produksi</span>
        </div>
        <ul className="notes-list">
          <li>
            <strong>Single Device Session Policy:</strong> 1 akun toko hanya dapat aktif pada 1 perangkat kasir fisik dalam satu waktu dengan heartbeat otomatis 2 menit.
          </li>
          <li>
            <strong>Inactivity Auto-Lock:</strong> Kasir otomatis terkunci dan logout setelah 30 menit tidak ada aktivitas fisik demi keamanan laci kas.
          </li>
          <li>
            <strong>Payment Gateway Midtrans Live Real-Money:</strong> Pembayaran langganan resmi uang asli melalui Snap QRIS Dinamis dan Virtual Account.
          </li>
          <li>
            <strong>Mobile Viewport Safe-Area Hardening:</strong> Tampilan kasir presisi pada seluruh tipe layar (iPhone Notch, Android Tablet, dan Desktop POS).
          </li>
          <li>
            <strong>Offline-First Resilience:</strong> Transaksi kasir tetap dapat berjalan lancar saat koneksi internet lokal toko terputus sementara.
          </li>
        </ul>
      </div>
    </div>
  );
}

export default SoftwareUpdatesView;
