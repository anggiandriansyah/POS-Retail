'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, ScanBarcode, Send, Smartphone, Wifi } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import {
  getPocketScannerTopic,
  type PocketScanAckPayload,
  type PocketScanPayload,
} from '../../utils/pocketScanner';
import BarcodeScanner from '../../components/BarcodeScanner';

export default function PocketScannerPage() {
  const [pairingCode, setPairingCode] = useState('');
  const [connected, setConnected] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [logs, setLogs] = useState<Array<{ id: string; text: string; ok: boolean }>>([]);
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const codeParam = new URLSearchParams(window.location.search).get('code');
    if (codeParam) {
      setPairingCode(codeParam.replace(/\D/g, '').slice(0, 6));
    }
  }, []);

  useEffect(() => {
    const clean = pairingCode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setConnected(false);
      return;
    }

    const topic = getPocketScannerTopic(clean);

    // Local BroadcastChannel fallback
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(topic);
      bc.onmessage = (ev) => {
        if (ev.data?.type === 'ack') {
          const ack = ev.data.payload as PocketScanAckPayload;
          setLogs((prev) => [
            {
              id: `${Date.now()}-${Math.random()}`,
              text: ack.found
                ? `Masuk keranjang: ${ack.productName || ack.barcode}`
                : `Barcode tidak ditemukan: ${ack.barcode}`,
              ok: ack.found,
            },
            ...prev.slice(0, 14),
          ]);
        }
      };
      bcRef.current = bc;
    }

    // Supabase Realtime Wireless channel
    if (supabase) {
      const ch = supabase.channel(topic);
      ch.on('broadcast', { event: 'scan_ack' }, ({ payload }) => {
        const ack = payload as PocketScanAckPayload;
        setLogs((prev) => [
          {
            id: `${Date.now()}-${Math.random()}`,
            text: ack.found
              ? `Masuk keranjang: ${ack.productName || ack.barcode}`
              : `Barcode tidak ditemukan: ${ack.barcode}`,
            ok: ack.found,
          },
          ...prev.slice(0, 14),
        ]);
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
  }, [pairingCode]);

  async function sendBarcode(rawCode: string) {
    const barcode = rawCode.trim();
    if (!barcode) return;

    const payload: PocketScanPayload = {
      barcode,
      scannedAt: new Date().toISOString(),
      deviceLabel: 'PocketScanner HP',
    };

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(40);
      } catch {
        // ignore vibration unsupported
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
      { id: `${Date.now()}-${Math.random()}`, text: `Terkirim: ${barcode}`, ok: true },
      ...prev.slice(0, 14),
    ]);
    setManualBarcode('');
  }

  return (
    <div style={{ maxWidth: '520px', margin: '0 auto', padding: '20px 16px 40px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <Link href="/login" className="btn btn-outline btn-sm">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Kembali</span>
        </Link>
        <span className={`badge ${connected ? 'badge-success' : 'badge-warning'}`}>
          <Wifi size={12} aria-hidden="true" />
          <span>{connected ? 'Terhubung ke Kasir' : 'Belum Terhubung'}</span>
        </span>
      </div>

      <section className="card" style={{ display: 'grid', gap: '14px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.25rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Smartphone size={20} aria-hidden="true" />
            <span>ALPHOS PocketScanner</span>
          </h1>
          <p className="muted-text" style={{ margin: '4px 0 0', fontSize: '0.86rem' }}>
            Masukkan kode pairing 6 digit dari layar kasir laptop untuk mengubah HP ini menjadi scanner barcode nirkabel.
          </p>
        </div>

        <div className="field">
          <label htmlFor="pocketCode">Kode Pairing 6 Digit</label>
          <input
            id="pocketCode"
            type="text"
            inputMode="numeric"
            maxLength={6}
            className="input"
            placeholder="Contoh: 482910"
            value={pairingCode}
            onChange={(e) => setPairingCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 800, letterSpacing: '0.16em' }}
          />
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={!connected}
          onClick={() => setShowCamera(true)}
          style={{ width: '100%', minHeight: '48px' }}
        >
          <ScanBarcode size={18} aria-hidden="true" />
          <span>Buka Kamera Pindai Barcode</span>
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendBarcode(manualBarcode);
          }}
          style={{ display: 'flex', gap: '8px' }}
        >
          <input
            type="text"
            className="input"
            placeholder="Atau ketik kode barcode manual..."
            value={manualBarcode}
            onChange={(e) => setManualBarcode(e.target.value)}
            disabled={!connected}
          />
          <button type="submit" className="btn btn-outline" disabled={!connected || !manualBarcode.trim()}>
            <Send size={15} aria-hidden="true" />
            <span>Kirim</span>
          </button>
        </form>

        <div>
          <h2 style={{ margin: '4px 0 8px', fontSize: '0.9rem' }}>Riwayat Pindaian Terakhir</h2>
          {logs.length === 0 ? (
            <p className="muted-text" style={{ margin: 0, fontSize: '0.82rem' }}>
              Belum ada barcode yang dipindai pada sesi ini.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '6px' }}>
              {logs.map((item) => (
                <li
                  key={item.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-elevated)',
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {showCamera && (
        <div className="card" style={{ marginTop: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <strong>Kamera Pindai Barcode</strong>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCamera(false)}>
              Tutup Kamera
            </button>
          </div>
          <BarcodeScanner
            onScan={(code) => {
              void sendBarcode(code);
            }}
          />
        </div>
      )}
    </div>
  );
}
