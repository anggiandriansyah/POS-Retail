'use client';

import { useState, type FormEvent } from 'react';
import { ClipboardCheck, KeyRound, Lock } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/useAuth';
import { useStoreSettings } from '../contexts/useStoreSettings';
import type { FeedbackMessage, Product, StockOpnameItem } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';
import { recordAuditLog } from '../utils/auditLog';

export interface StockOpnamePanelProps {
  products: Product[];
  onProductsChanged: () => Promise<void>;
}

function generateOpnameCode(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = Math.floor(100 + Math.random() * 900);
  return `OPN-${datePart}-${randPart}`;
}

export default function StockOpnamePanel({
  products,
  onProductsChanged,
}: StockOpnamePanelProps) {
  const { profile } = useAuth();
  const { settings } = useStoreSettings();
  const allowed = canUseFeature(profile, 'stock_opname');

  const [counts, setCounts] = useState<Record<string, string>>({});
  const [pin, setPin] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  if (!allowed) {
    return (
      <section className="card">
        <div className="section-header">
          <h2>
            <ClipboardCheck size={18} /> Stock Opname & Audit Selisih Fisik
          </h2>
          <span className="pill-badge">
            <Lock size={12} /> Eksklusif Gen Gamma
          </span>
        </div>
        <p className="muted-text">
          Lakukan hitung fisik stok rak vs sistem, hitung otomatis nilai Rupiah selisih HPP, dan kunci penyesuaian stok dengan PIN Owner 6 digit pada paket Gen Gamma.
        </p>
      </section>
    );
  }

  const changedItems: StockOpnameItem[] = products
    .filter((p) => counts[p.id] !== undefined && counts[p.id].trim() !== '')
    .map((p) => {
      const physical = Math.max(0, parseInt(counts[p.id], 10) || 0);
      const diffQty = physical - p.stock;
      return {
        product_id: p.id,
        product_name: p.name,
        barcode: p.barcode,
        system_stock: p.stock,
        physical_stock: physical,
        diff_qty: diffQty,
        buy_price: p.buy_price,
        diff_value: diffQty * p.buy_price,
      };
    });

  const totalDiffQty = changedItems.reduce((s, i) => s + i.diff_qty, 0);
  const totalDiffValue = changedItems.reduce((s, i) => s + i.diff_value, 0);

  async function handleFinalizeOpname(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || changedItems.length === 0) return;

    const expectedPin = (settings.owner_pin || '123456').trim();
    if (pin.trim() !== expectedPin) {
      setFeedback({ type: 'error', text: 'PIN Otorisasi Owner tidak valid.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const opnameCode = generateOpnameCode();

      for (const item of changedItems) {
        if (item.diff_qty !== 0) {
          await supabase
            .from('products')
            .update({ stock: item.physical_stock })
            .eq('id', item.product_id);
          await supabase.from('stock_logs').insert({
            product_id: item.product_id,
            type: item.diff_qty > 0 ? 'in' : 'out',
            qty: item.diff_qty,
            note: `Stock Opname ${opnameCode}${notes.trim() ? `: ${notes.trim()}` : ''}`,
          });
        }
      }

      const actorName = profile?.full_name || profile?.username || 'Owner';
      const { error } = await supabase.from('stock_opnames').insert({
        opname_code: opnameCode,
        counted_by: actorName,
        authorized_by: actorName,
        total_items: changedItems.length,
        total_diff_qty: totalDiffQty,
        total_diff_value: totalDiffValue,
        items: changedItems,
        notes: notes.trim() || null,
      });
      if (error) throw error;

      await recordAuditLog(supabase, {
        actorName,
        actorRole: profile?.role || 'owner',
        action: 'STOCK_OPNAME_FINALIZED',
        entity: 'stock_opnames',
        details: `${opnameCode}: ${changedItems.length} SKU diaudit, selisih ${totalDiffQty} pcs (${formatRupiah(totalDiffValue)})`,
      });

      setCounts({});
      setPin('');
      setNotes('');
      setFeedback({
        type: 'success',
        text: `Stock Opname ${opnameCode} selesai. ${changedItems.length} produk telah disesuaikan.`,
      });
      await onProductsChanged();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan Stock Opname.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <div className="section-header">
        <h2>
          <ClipboardCheck size={18} /> Stock Opname & Audit Selisih Fisik
        </h2>
        <span className="pill-badge">
          Selisih Nilai HPP: {formatRupiah(totalDiffValue)}
        </span>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <div className="table-wrap" style={{ maxHeight: '260px', overflowY: 'auto', marginBottom: '12px' }}>
        <table>
          <thead>
            <tr>
              <th>Produk</th>
              <th>Stok Sistem</th>
              <th>Stok Fisik (Hitung)</th>
              <th>Selisih</th>
              <th>Nilai HPP Selisih</th>
            </tr>
          </thead>
          <tbody>
            {products.slice(0, 30).map((p) => {
              const rawVal = counts[p.id] ?? '';
              const hasVal = rawVal.trim() !== '';
              const phys = hasVal ? Math.max(0, parseInt(rawVal, 10) || 0) : p.stock;
              const diff = hasVal ? phys - p.stock : 0;
              return (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    <div className="muted-text" style={{ fontSize: '0.75rem' }}>{p.barcode}</div>
                  </td>
                  <td>{p.stock}</td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className="input"
                      style={{ width: '90px', padding: '4px 8px' }}
                      value={rawVal}
                      placeholder={String(p.stock)}
                      onChange={(e) =>
                        setCounts((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                    />
                  </td>
                  <td>
                    <strong className={diff < 0 ? 'text-danger' : diff > 0 ? 'text-success' : ''}>
                      {hasVal ? (diff > 0 ? `+${diff}` : diff) : '-'}
                    </strong>
                  </td>
                  <td>{hasVal ? formatRupiah(diff * p.buy_price) : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <form onSubmit={handleFinalizeOpname} className="product-form">
        <div className="form-grid">
          <label>
            Catatan Opname (Opsional)
            <input
              type="text"
              className="input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Opname mingguan rak depan"
            />
          </label>
          <label>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <KeyRound size={14} /> PIN Otorisasi Owner *
            </span>
            <input
              type="password"
              className="input"
              maxLength={8}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="PIN Owner (default: 123456)"
              required
            />
          </label>
        </div>
        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={saving || changedItems.length === 0}
          >
            {saving ? 'Menyimpan...' : `Finalisasi Opname (${changedItems.length} Produk)`}
          </button>
        </div>
      </form>
    </section>
  );
}
