'use client';

import { useEffect, useState } from 'react';
import { Monitor, QrCode, ShoppingBag, CheckCircle2, Wifi } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { formatRupiah } from '../../utils/format';
import {
  CFD_CHANNEL_NAME,
  type CustomerDisplayPayload,
} from '../../utils/customerDisplay';
import AlphosLogo from '../../components/AlphosLogo';

const INITIAL_PAYLOAD: CustomerDisplayPayload = {
  mode: 'idle',
  storeName: 'ALPHOS Smart Retail',
  items: [],
  subtotal: 0,
  discount: 0,
  total: 0,
  updatedAt: 0,
};

export default function CustomerDisplayPage() {
  const [data, setData] = useState<CustomerDisplayPayload>(INITIAL_PAYLOAD);
  const [pairingInput, setPairingInput] = useState('');
  const [activeCode, setActiveCode] = useState('');

  // 1. Local BroadcastChannel listener (dual monitor on same browser, <5ms)
  useEffect(() => {
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(CFD_CHANNEL_NAME);
    ch.onmessage = (ev: MessageEvent<CustomerDisplayPayload>) => {
      if (ev.data && typeof ev.data === 'object') {
        setData(ev.data);
      }
    };
    return () => ch.close();
  }, []);

  // 2. Wireless Supabase Realtime listener (tablet/spare phone via 6-digit code)
  useEffect(() => {
    if (!supabase || !activeCode) return;
    const client = supabase;
    const channel = client
      .channel(`cfd:${activeCode}`)
      .on('broadcast', { event: 'cfd_update' }, (msg) => {
        if (msg.payload && typeof msg.payload === 'object') {
          setData(msg.payload as CustomerDisplayPayload);
        }
      })
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [activeCode]);

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'var(--bg)',
        color: 'var(--text)',
        display: 'flex',
        flexDirection: 'column',
        padding: '20px',
        gap: '16px',
      }}
    >
      <header
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '14px 18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlphosLogo variant="light" width={120} height={30} />
          <div>
            <strong style={{ fontSize: '1.05rem', display: 'block' }}>{data.storeName}</strong>
            <span className="muted-text" style={{ fontSize: '0.8rem' }}>
              ALPHOS TwinScreen • Layar Pelanggan
            </span>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setActiveCode(pairingInput.trim().toUpperCase());
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <input
            type="text"
            className="input"
            maxLength={8}
            value={pairingInput}
            onChange={(e) => setPairingInput(e.target.value.toUpperCase())}
            placeholder="Kode Pairing 6 Digit"
            style={{ width: '160px', fontSize: '0.82rem' }}
          />
          <button type="submit" className="btn btn-outline btn-sm">
            <Wifi size={14} /> {activeCode ? `Terhubung (${activeCode})` : 'Hubungkan'}
          </button>
        </form>
      </header>

      <main style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
        {data.mode === 'qris' ? (
          <div className="card" style={{ maxWidth: '420px', width: '100%', textAlign: 'center', padding: '24px' }}>
            <QrCode size={28} style={{ color: 'var(--primary)', marginBottom: '8px' }} />
            <h2 style={{ margin: '0 0 6px' }}>Silakan Scan QRIS</h2>
            <p className="muted-text" style={{ margin: '0 0 14px' }}>
              Total Tagihan Lunas: <strong>{formatRupiah(data.total)}</strong>
            </p>
            {data.qrisUrl ? (
              <img
                src={data.qrisUrl}
                alt="QRIS Pembayaran"
                width={240}
                height={240}
                style={{ margin: '0 auto', display: 'block', borderRadius: '10px' }}
              />
            ) : (
              <div className="alert alert-success">Menunggu kode QRIS dari kasir...</div>
            )}
          </div>
        ) : data.mode === 'paid' ? (
          <div className="card" style={{ maxWidth: '460px', width: '100%', textAlign: 'center', padding: '28px' }}>
            <CheckCircle2 size={44} style={{ color: 'var(--primary)', marginBottom: '10px' }} />
            <h1 style={{ margin: '0 0 8px' }}>Terima Kasih!</h1>
            <p className="muted-text" style={{ margin: '0 0 12px' }}>
              Pembayaran Lunas: <strong>{formatRupiah(data.total)}</strong>
            </p>
            {(data.changeAmount || 0) > 0 && (
              <div className="alert alert-success">
                Kembalian Anda: <strong>{formatRupiah(data.changeAmount)}</strong>
              </div>
            )}
          </div>
        ) : data.mode === 'cart' && data.items.length > 0 ? (
          <div className="card" style={{ maxWidth: '680px', width: '100%', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShoppingBag size={20} /> Rincian Belanja Anda
              </h2>
              {data.memberName && (
                <span className="pill-badge">Member: {data.memberName}</span>
              )}
            </div>

            <div className="table-wrap" style={{ marginBottom: '16px' }}>
              <table>
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th>Qty</th>
                    <th>Harga</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item, idx) => (
                    <tr key={idx}>
                      <td><strong>{item.name}</strong></td>
                      <td>{item.qty}x</td>
                      <td>{formatRupiah(item.price)}</td>
                      <td><strong>{formatRupiah(item.subtotal)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ borderTop: '2px solid var(--border)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {data.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--primary)' }}>
                  <span>Anda Hemat</span>
                  <strong>-{formatRupiah(data.discount)}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.35rem', fontWeight: 800 }}>
                <span>TOTAL BAYAR</span>
                <span style={{ color: 'var(--primary)' }}>{formatRupiah(data.total)}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="card" style={{ maxWidth: '520px', width: '100%', textAlign: 'center', padding: '32px' }}>
            <Monitor size={36} style={{ color: 'var(--primary)', marginBottom: '10px' }} />
            <h1 style={{ margin: '0 0 8px' }}>Selamat Datang di {data.storeName}</h1>
            <p className="muted-text" style={{ margin: '0 0 16px' }}>
              Layar ini akan menampilkan rincian belanja dan kode QRIS secara otomatis saat kasir memindai produk Anda.
            </p>
            {data.promos && data.promos.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left' }}>
                <strong>Promo Aktif Hari Ini:</strong>
                {data.promos.map((p, idx) => (
                  <div key={idx} className="alert alert-success" style={{ margin: 0 }}>
                    {p.name} {p.code ? `(Kode: ${p.code})` : ''}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
