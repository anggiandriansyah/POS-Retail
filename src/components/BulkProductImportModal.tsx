'use client';

import { useState, type ChangeEvent } from 'react';
import { Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/useAuth';
import type { FeedbackMessage } from '../types/pos';
import { recordAuditLog } from '../utils/auditLog';

interface ParsedRow {
  barcode: string;
  name: string;
  category: string;
  buy_price: number;
  sell_price: number;
  stock: number;
  min_stock: number;
  expiry_date: string | null;
}

export interface BulkProductImportModalProps {
  onClose: () => void;
  onImported: () => Promise<void>;
}

const TEMPLATE_CSV = [
  'barcode,name,category,buy_price,sell_price,stock,min_stock,expiry_date',
  '899100991,Teh Botol 350ml,Minuman,3500,5000,48,10,2027-06-30',
  '899100992,Biskuit Coklat 120g,Snack,6000,9000,30,5,2027-03-15',
].join('\n');

function parseCsvLines(text: string): ParsedRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const rows: ParsedRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 2) continue;
    const barcode = cols[0];
    const name = cols[1];
    if (!barcode || !name) continue;
    rows.push({
      barcode,
      name,
      category: cols[2] || 'Umum',
      buy_price: Math.max(0, Number(cols[3]) || 0),
      sell_price: Math.max(0, Number(cols[4]) || 0),
      stock: Math.max(0, parseInt(cols[5] || '0', 10) || 0),
      min_stock: Math.max(0, parseInt(cols[6] || '5', 10) || 5),
      expiry_date: cols[7] && /^\d{4}-\d{2}-\d{2}$/.test(cols[7]) ? cols[7] : null,
    });
  }
  return rows;
}

export default function BulkProductImportModal({
  onClose,
  onImported,
}: BulkProductImportModalProps) {
  const { profile } = useAuth();
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  function handleDownloadTemplate() {
    const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_produk_alphos.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseCsvLines(text);
      if (parsed.length === 0) {
        setFeedback({
          type: 'error',
          text: 'File CSV kosong atau format kolom tidak sesuai template.',
        });
        setRows([]);
        return;
      }
      setRows(parsed);
      setFeedback({
        type: 'success',
        text: `${parsed.length} produk siap diimpor. Periksa pratinjau di bawah lalu klik Impor Sekarang.`,
      });
    };
    reader.readAsText(file);
  }

  async function handleCommitImport() {
    if (!supabase || rows.length === 0) return;
    setImporting(true);
    setFeedback(null);
    try {
      const { error } = await supabase.from('products').upsert(rows, { onConflict: 'barcode' });
      if (error) throw error;
      await recordAuditLog(supabase, {
        actorName: profile?.full_name || profile?.username || 'Owner',
        actorRole: profile?.role || 'owner',
        action: 'BULK_CSV_IMPORT',
        entity: 'products',
        details: `Import massal ${rows.length} produk via CSV`,
      });
      await onImported();
      onClose();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengimpor produk CSV.',
      });
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <FileSpreadsheet size={18} /> Import Produk Massal (CSV)
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <p className="muted-text" style={{ fontSize: '0.84rem', marginTop: 0 }}>
          Pindahkan ratusan katalog barang dari Excel atau POS lama dalam hitungan detik. Gunakan template CSV resmi ALPHOS agar kolom terbaca presisi.
        </p>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleDownloadTemplate}>
            <Download size={14} /> Unduh Template CSV
          </button>
          <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} /> Pilih File CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </label>
        </div>

        {feedback && (
          <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
            {feedback.text}
          </div>
        )}

        {rows.length > 0 && (
          <div className="table-wrap" style={{ maxHeight: '220px', overflowY: 'auto', marginBottom: '12px' }}>
            <table>
              <thead>
                <tr>
                  <th>Barcode</th>
                  <th>Nama Produk</th>
                  <th>HPP</th>
                  <th>Jual</th>
                  <th>Stok</th>
                  <th>Expired</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 20).map((r, idx) => (
                  <tr key={idx}>
                    <td><code>{r.barcode}</code></td>
                    <td>{r.name}</td>
                    <td>{r.buy_price}</td>
                    <td>{r.sell_price}</td>
                    <td>{r.stock}</td>
                    <td>{r.expiry_date || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Batal
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={rows.length === 0 || importing}
            onClick={handleCommitImport}
          >
            {importing ? 'Mengimpor...' : `Impor ${rows.length} Produk`}
          </button>
        </div>
      </div>
    </div>
  );
}
