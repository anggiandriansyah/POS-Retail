'use client';

import { useEffect } from 'react';
import { CheckCircle2, FileText, ShieldCheck, X } from 'lucide-react';

export const TERMS_VERSION = 'v1.0.0';

interface TermsAndPrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
  isEn?: boolean;
}

export default function TermsAndPrivacyModal({
  isOpen,
  onClose,
  onAccept,
  isEn = false,
}: TermsAndPrivacyModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card terms-modal-card">
        <div className="modal-header terms-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <span className="terms-header-icon" aria-hidden="true">
              <FileText size={18} />
            </span>
            <div style={{ minWidth: 0 }}>
              <h2 id="terms-modal-title" style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                {isEn ? 'Terms of Service & Privacy Policy' : 'Syarat & Ketentuan serta Kebijakan Privasi'}
              </h2>
              <p className="muted-text" style={{ margin: '2px 0 0', fontSize: '0.78rem' }}>
                ALPHOS Smart Retail OS • PT AlphaGen Ecosystem • {TERMS_VERSION}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={isEn ? 'Close modal' : 'Tutup'}
          >
            <X size={18} />
          </button>
        </div>

        <div className="terms-modal-body">
          <p>
            Selamat datang di <strong>ALPHOS Smart Retail OS</strong>, platform Point of Sale (POS) dan manajemen inventaris ritel berbasis cloud yang dioperasikan oleh <strong>PT AlphaGen Ecosystem</strong>. Dengan mendaftar atau menggunakan layanan kami (baik paket gratis maupun berbayar), Anda menyetujui ketentuan berikut:
          </p>

          <h4>1. Definisi & Ruang Lingkup Layanan</h4>
          <p>
            ALPHOS menyediakan perangkat lunak kasir cloud (Web, Desktop, & Mobile), manajemen stok, rekonsiliasi shift kasir, dan analitik toko untuk pemilik usaha (Owner) dan staf kasir resmi.
          </p>

          <h4>2. Kelayakan, Keamanan Akun & Single Device Policy</h4>
          <ul>
            <li>Pengguna wajib berusia minimal 18 tahun atau mewakili badan usaha yang sah dan memberikan data pendaftaran yang akurat.</li>
            <li>Demi integritas transaksi dan keamanan laci kas, <strong>1 akun hanya dapat aktif pada 1 perangkat dalam satu waktu</strong> (Single Device Policy) dan otomatis logout jika tidak ada aktivitas selama 30 menit.</li>
          </ul>

          <h4>3. Paket Langganan & Kebijakan Pembayaran</h4>
          <ul>
            <li>Tersedia paket <strong>Gen Alpha (Rp 0 / Selamanya)</strong>, <strong>Gen Beta (Rp 20.000 / Bulan)</strong>, dan <strong>Gen Gamma (Rp 30.000 / Bulan)</strong>.</li>
            <li>Pembayaran berbayar diproses melalui payment gateway resmi berlisensi Bank Indonesia (QRIS Dinamis & Virtual Account).</li>
            <li>Biaya langganan yang telah dibayarkan bersifat <strong>final (non-refundable)</strong>, kecuali terbukti terjadi kegagalan sistem teknis fatal dari pihak kami sejak awal periode.</li>
          </ul>

          <h4>4. Penggunaan yang Dilarang (Acceptable Use Policy)</h4>
          <p>
            Pengguna dilarang memperjualbelikan barang/jasa ilegal menurut hukum Republik Indonesia (narkotika, senjata ilegal, barang selundupan/curian), memanipulasi nota, atau mencoba meretas sistem. Pelanggaran memberi hak penuh kepada kami untuk membekukan akun seketika tanpa pengembalian dana.
          </p>

          <h4>5. Kepemilikan Data & Kepatuhan UU PDP</h4>
          <p>
            Seluruh data produk, harga, dan transaksi toko adalah <strong>hak milik penuh Anda</strong>. Kami melindungi data pribadi Anda sesuai amanat <strong>Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)</strong>.
          </p>

          <h4>6. Pembatasan Tanggung Jawab</h4>
          <p>
            Layanan disediakan sebagaimana adanya (<em>as-is</em>). PT AlphaGen Ecosystem tidak bertanggung jawab atas selisih uang fisik laci akibat kelalaian manusia, kesalahan input pajak/harga mandiri oleh toko, atau gangguan jaringan internet/listrik lokal di lokasi toko.
          </p>

          <h4>7. Hukum yang Berlaku & Kontak Resmi</h4>
          <p>
            Ketentuan ini tunduk pada hukum Republik Indonesia. Pertanyaan hukum atau bantuan dapat menghubungi{' '}
            <a href="mailto:alphagen.ecosystem@gmail.com">alphagen.ecosystem@gmail.com</a> atau{' '}
            <a href="mailto:alphos.helpdesk@gmail.com">alphos.helpdesk@gmail.com</a>.
          </p>
        </div>

        <div className="terms-modal-footer">
          <span className="terms-legal-note">
            <ShieldCheck size={15} className="text-primary" />
            <span>{isEn ? 'Protected under UU PDP No. 27/2022' : 'Kepatuhan UU PDP No. 27 Tahun 2022'}</span>
          </span>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              {isEn ? 'Close' : 'Tutup'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onAccept();
                onClose();
              }}
            >
              <CheckCircle2 size={16} />
              <span>{isEn ? 'I Understand & Agree' : 'Saya Mengerti & Setuju'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
