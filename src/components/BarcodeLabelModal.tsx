'use client';

import { useState } from 'react';
import { Barcode, Printer, X } from 'lucide-react';
import type { Product } from '../types/pos';
import { formatRupiah } from '../utils/format';

interface BarcodeLabelModalProps {
  product: Product;
  onClose: () => void;
}

function renderBarcodeBars(code: string): number[] {
  const source = code || '000000';
  const widths: number[] = [];
  for (let i = 0; i < source.length; i++) {
    const charCode = source.charCodeAt(i);
    widths.push((charCode % 3) + 1);
    widths.push(((charCode >> 2) % 2) + 1);
  }
  return widths;
}

export default function BarcodeLabelModal({ product, onClose }: BarcodeLabelModalProps) {
  const [copies, setCopies] = useState(4);
  const bars = renderBarcodeBars(product.barcode);
  const safeCopies = Math.max(1, Math.min(24, copies));

  let cursorX = 8;
  const barElements = bars.map((w, idx) => {
    const rect =
      idx % 2 === 0 ? (
        <rect key={idx} x={cursorX} y={4} width={w * 1.5} height={34} fill="currentColor" />
      ) : null;
    cursorX += w * 1.8;
    return rect;
  });

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="barcode-label-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card-wide" style={{ maxWidth: '640px', width: '100%' }}>
        <div className="modal-header no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 id="barcode-label-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Barcode size={18} /> Cetak Stiker Barcode & Label Harga Rak
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: 600 }}>
            <span>Jumlah Label:</span>
            <input
              type="number"
              className="input"
              min={1}
              max={24}
              value={copies}
              onChange={(e) => setCopies(Number(e.target.value) || 1)}
              style={{ width: '80px' }}
            />
          </label>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
            <Printer size={15} />
            <span>Cetak Stiker / PDF</span>
          </button>
        </div>

        <div className="barcode-label-grid">
          {Array.from({ length: safeCopies }).map((_, i) => (
            <div key={i} className="barcode-label-card">
              <div className="barcode-label-name">{product.name}</div>
              <div className="barcode-label-price">{formatRupiah(product.sell_price)}</div>
              <svg
                width="100%"
                height="42"
                viewBox={`0 0 ${Math.max(120, cursorX + 8)} 42`}
                aria-label={`Barcode ${product.barcode}`}
              >
                {barElements}
              </svg>
              <div className="barcode-label-code">{product.barcode}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
