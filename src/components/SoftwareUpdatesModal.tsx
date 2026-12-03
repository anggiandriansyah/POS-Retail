'use client';

import { CheckCircle2, X } from 'lucide-react';
import { APP_VERSION } from '../utils/format';

export interface SoftwareUpdatesModalProps {
  onClose: () => void;
}

const HIGHLIGHTS = [
  {
    title: 'Revamp 3 Tema Struk Fisik + QR Tengah & Salinan Kasir',
    tier: 'Standar Ritel (Semua) / Grosir & Eco (Gen Beta+)',
    desc: 'Tampilan struk presisi rata kiri-kanan, 1 QR ISO di tengah menuju E-Receipt Digital bersih, serta tombol Cetak Salinan Kasir ringkas.',
  },
  {
    title: 'ALPHOS TwinScreen (Layar Pelanggan Kedua)',
    tier: 'Gen Beta (Lokal) / Gen Gamma (Nirkabel 6-Digit)',
    desc: 'Ubah monitor kedua atau tablet/HP bekas menjadi layar pelanggan untuk rincian belanja live, promo aktif, dan tampilan QRIS otomatis.',
  },
  {
    title: 'ALPHOS StockIQ & Stock Opname Ber-PIN Owner',
    tier: 'Gen Gamma',
    desc: 'Pantau barang laris hampir habis, deteksi rupiah modal mengendap di dead stock, peringatan kadaluarsa H-30, dan audit stok fisik ber-PIN.',
  },
  {
    title: 'ALPHOS StaffTrust & Bulk Import CSV Produk',
    tier: 'Gen Beta (CSV) / Gen Gamma (StaffTrust)',
    desc: 'Impor ratusan katalog barang dari Excel/CSV dalam hitungan detik serta rapor omzet & akurasi kas laci per kasir.',
  },
  {
    title: 'SpeedDesk & Direct Bluetooth Thermal Print 58mm',
    tier: 'Semua Paket',
    desc: 'Chip pecahan uang Rupiah pintar (Uang Pas & pecahan terdekat), kunci layar kasir sementara ber-PIN, serta cetak langsung printer Bluetooth.',
  },
];

export default function SoftwareUpdatesModal({ onClose }: SoftwareUpdatesModalProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: '560px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 style={{ margin: 0 }}>Apa yang Baru di ALPHOS v{APP_VERSION}</h3>
            <span className="muted-text" style={{ fontSize: '0.8rem' }}>
              Catatan rilis pembaruan sistem ALPHOS Smart Retail OS
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
          {HIGHLIGHTS.map((item) => (
            <div
              key={item.title}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                background: 'var(--bg-elevated)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.88rem' }}>
                  <CheckCircle2 size={15} style={{ color: 'var(--primary)' }} /> {item.title}
                </strong>
                <span className="pill-badge" style={{ fontSize: '0.72rem' }}>{item.tier}</span>
              </div>
              <p className="muted-text" style={{ margin: '4px 0 0', fontSize: '0.8rem', lineHeight: 1.45 }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Mengerti, Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
