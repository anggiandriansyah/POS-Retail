'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Link2,
  Link2Off,
  ScanBarcode,
  Send,
  Smartphone,
  Wifi,
  Zap,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { APP_VERSION, formatRupiah } from '../../utils/format';
import {
  getPocketScannerTopic,
  type PocketScanAckPayload,
  type PocketScanPayload,
} from '../../utils/pocketScanner';
import AlphosLogo from '../../components/AlphosLogo';
import ThemeLangToggles from '../../components/ThemeLangToggles';
import BarcodeScanner from '../../components/BarcodeScanner';

interface ScanHistoryEntry {
  id: string;
  barcode: string;
  label: string;
  price?: number;
  time: string;
  status: 'sent' | 'found' | 'missing';
}

function formatNowShort(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function PocketScannerPage() {
  const [codeDraft, setCodeDraft] = useState('');
  const [activeCode, setActiveCode] = useState('');
  const [connected, setConnected] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [logs, setLogs] = useState<ScanHistoryEntry[]>([]);

  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const codeParam = new URLSearchParams(window.location.search).get('code');
    if (codeParam) {
      const clean = codeParam.replace(/\D/g, '').slice(0, 6);
      setCodeDraft(clean);
      if (clean.length === 6) {
        setActiveCode(clean);
      }
    }
  }, []);

  useEffect(() => {
    if (activeCode.length !== 6) {
      setConnected(false);
      return;
    }

    const topic = getPocketScannerTopic(activeCode);

    const handleAck = (ack: PocketScanAckPayload) => {
      setLogs((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          barcode: ack.barcode,
          label: ack.found
            ? ack.productName || 'Produk masuk keranjang'
            : 'Barcode belum terdaftar di katalog',
          price: ack.price,
          time: formatNowShort(),
          status: ack.found ? 'found' : 'missing',
        },
        ...prev.slice(0, 14),
      ]);
    };

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(topic);
      bc.onmessage = (ev) => {
        if (ev.data?.type === 'ack' && ev.data.payload) {
          handleAck(ev.data.payload as PocketScanAckPayload);
        }
      };
      bcRef.current = bc;
    }

    if (supabase) {
      const ch = supabase.channel(topic);
      ch.on('broadcast', { event: 'scan_ack' }, ({ payload }) => {
        if (payload) handleAck(payload as PocketScanAckPayload);
      }).subscribe((status) => {
        setConnected(status === 'SUBSCRIBED');
      });
      channelRef.current = ch;
    } else {
      setConnected(true);
    }

    return () => {
      if (bcRef.current) {
        bcRef.current.close();
        bcRef.current = null;
      }
      if (channelRef.current && supabase) {
        void supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [activeCode]);

  async function sendBarcode(rawCode: string) {
    const barcode = rawCode.trim();
    if (!barcode || !connected) return;

    const payload: PocketScanPayload = {
      barcode,
      scannedAt: new Date().toISOString(),
      deviceLabel: 'PocketScanner HP',
    };

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(40);
      } catch {
        // ignore unsupported device vibration
      }
    }

    if (bcRef.current) {
      bcRef.current.postMessage({ type: 'scan', payload });
    }
    if (channelRef.current) {
      await channelRef.current.send({
        type: 'broadcast',
        event: 'scan_barcode',
        payload,
      });
    }

    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random()}`,
        barcode,
        label: 'Dikirim ke layar kasir',
        time: formatNowShort(),
        status: 'sent',
      },
      ...prev.slice(0, 14),
    ]);
    setManualBarcode('');
  }

  function handleConnectSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = codeDraft.replace(/\D/g, '').slice(0, 6);
    if (clean.length === 6) {
      setActiveCode(clean);
      setShowCamera(true);
    }
  }

  function handleDisconnect() {
    setActiveCode('');
    setShowCamera(false);
  }

  return (
    <div className="pocket-scanner-shell">
      {/* Top Branded Header matching ALPHOS TwinScreen & Login */}
      <header className="card pocket-scanner-topbar">
        <div className="pocket-scanner-brand">
          <AlphosLogo variant="light" width={116} height={28} />
          <div className="pocket-scanner-brand-meta">
            <strong>ALPHOS PocketScanner</strong>
            <span className="muted-text">
              Scanner Nirkabel Kasir • <code>v{APP_VERSION}</code>
            </span>
          </div>
        </div>

        <div className="pocket-scanner-top-actions">
          <span className={`badge ${connected ? 'badge-success' : 'badge-warning'}`}>
            <Wifi size={12} aria-hidden="true" />
            <span>{connected ? `Terhubung #${activeCode}` : 'Menunggu Pairing'}</span>
          </span>
          <ThemeLangToggles compact />
          <Link href="/login" className="btn btn-outline btn-sm">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Ke Kasir</span>
          </Link>
        </div>
      </header>

      {/* Main Split Card matching ALPHOS LoginPage Visual Identity */}
      <main className="pocket-scanner-main">
        <div className="pocket-scanner-split-card">
          {/* Left Mint-Emerald Guide Panel */}
          <aside className="pocket-scanner-guide">
            <div>
              <h1>Scanner Barcode Nirkabel dari HP Anda</h1>
              <p className="pocket-scanner-guide-lead">
                Gunakan kamera belakang HP untuk menembak barcode barang langsung ke keranjang kasir di laptop atau tablet secara real-time.
              </p>
            </div>

            <div className="pocket-scanner-step-list">
              <div className="pocket-scanner-step-card">
                <div className="pocket-scanner-step-icon">
                  <Link2 size={18} aria-hidden="true" />
                </div>
                <div>
                  <strong>1. Buka Kode di Kasir Laptop</strong>
                  <p>Masuk ke Mode Kasir lalu klik tombol PocketScanner di atas keranjang untuk melihat 6 digit kode sesi.</p>
                </div>
              </div>

              <div className="pocket-scanner-step-card">
                <div className="pocket-scanner-step-icon">
                  <Smartphone size={18} aria-hidden="true" />
                </div>
                <div>
                  <strong>2. Masukkan 6 Digit Pairing</strong>
                  <p>Ketik kode 6 angka di panel samping untuk menyambungkan HP ini ke kanal keranjang kasir.</p>
                </div>
              </div>

              <div className="pocket-scanner-step-card">
                <div className="pocket-scanner-step-icon">
                  <Zap size={18} aria-hidden="true" />
                </div>
                <div>
                  <strong>3. Pindai & Konfirmasi Instan</strong>
                  <p>Setiap barcode yang dipindai langsung masuk ke keranjang kasir disertai umpan balik status di layar ini.</p>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Interactive Scanner Console */}
          <section className="pocket-scanner-console">
            {!activeCode ? (
              <form onSubmit={handleConnectSubmit} className="pocket-scanner-pair-form">
                <div>
                  <h2>Hubungkan Perangkat ke Kasir</h2>
                  <p className="muted-text">
                    Masukkan 6 digit angka yang tampil pada tombol <strong>Scanner HP</strong> di layar kasir utama.
                  </p>
                </div>

                <div className="field">
                  <label htmlFor="pocketPairInput">Kode Pairing 6 Digit</label>
                  <input
                    id="pocketPairInput"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    className="input pocket-scanner-pin-input"
                    placeholder="000000"
                    value={codeDraft}
                    onChange={(e) => setCodeDraft(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <span className="muted-text" style={{ fontSize: '0.78rem' }}>
                    Terisi {codeDraft.length}/6 digit angka
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary pocket-scanner-primary-btn"
                  disabled={codeDraft.length !== 6}
                >
                  <Wifi size={16} aria-hidden="true" />
                  <span>Hubungkan ke Layar Kasir</span>
                </button>
              </form>
            ) : (
              <div className="pocket-scanner-active-wrap">
                <div className="pocket-scanner-session-bar">
                  <div>
                    <span className="muted-text" style={{ fontSize: '0.76rem', display: 'block' }}>
                      Kanal Sesi Aktif
                    </span>
                    <strong className="pocket-scanner-session-code">#{activeCode}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleDisconnect}
                  >
                    <Link2Off size={14} aria-hidden="true" />
                    <span>Ganti Kode</span>
                  </button>
                </div>

                {showCamera ? (
                  <div className="pocket-scanner-camera-box">
                    <div className="pocket-scanner-camera-head">
                      <strong>Kamera Pindai Aktif</strong>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setShowCamera(false)}
                      >
                        Sembunyikan Kamera
                      </button>
                    </div>
                    <BarcodeScanner
                      onScan={(code) => {
                        void sendBarcode(code);
                      }}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary pocket-scanner-primary-btn"
                    onClick={() => setShowCamera(true)}
                  >
                    <ScanBarcode size={18} aria-hidden="true" />
                    <span>Buka Kamera Pindai Barcode</span>
                  </button>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendBarcode(manualBarcode);
                  }}
                  className="pocket-scanner-manual-row"
                >
                  <input
                    type="text"
                    className="input"
                    aria-label="Kode barcode manual"
                    placeholder="Ketik kode barcode / SKU manual..."
                    value={manualBarcode}
                    onChange={(e) => setManualBarcode(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-outline"
                    disabled={!manualBarcode.trim()}
                  >
                    <Send size={15} aria-hidden="true" />
                    <span>Kirim</span>
                  </button>
                </form>

                <div className="pocket-scanner-log-section">
                  <div className="pocket-scanner-log-head">
                    <h3>Riwayat Pindaian Sesi Ini</h3>
                    <span className="muted-text" style={{ fontSize: '0.78rem' }}>
                      {logs.length} aktivitas
                    </span>
                  </div>

                  {logs.length === 0 ? (
                    <div className="pocket-scanner-empty-log">
                      Arahkan kamera ke barcode produk atau ketik SKU di atas untuk menembak barang pertama ke keranjang kasir.
                    </div>
                  ) : (
                    <ul className="pocket-scanner-log-list">
                      {logs.map((entry) => (
                        <li key={entry.id} className="pocket-scanner-log-item">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                            {entry.status === 'missing' ? (
                              <AlertTriangle size={15} style={{ color: 'var(--warning-text)', flexShrink: 0 }} aria-hidden="true" />
                            ) : (
                              <CheckCircle2 size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} aria-hidden="true" />
                            )}
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ display: 'block', fontSize: '0.84rem' }}>{entry.label}</strong>
                              <span className="muted-text" style={{ fontSize: '0.75rem' }}>
                                <code>{entry.barcode}</code> • {entry.time}
                              </span>
                            </div>
                          </div>
                          {typeof entry.price === 'number' && entry.price > 0 && (
                            <strong style={{ fontSize: '0.84rem', whiteSpace: 'nowrap' }}>
                              {formatRupiah(entry.price)}
                            </strong>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
