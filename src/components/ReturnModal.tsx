'use client';

import { useState, type FormEvent } from 'react';
import { KeyRound, RotateCcw, X } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { Transaction, TransactionItem } from '../types/pos';
import { formatRupiah } from '../utils/format';

interface ReturnModalProps {
  transaction: Transaction;
  items: TransactionItem[];
  expectedPin: string;
  authorizedByName: string;
  onClose: () => void;
  onCompleted: (invoiceNumber: string) => void;
}

export default function ReturnModal({
  transaction,
  items,
  expectedPin,
  authorizedByName,
  onClose,
  onCompleted,
}: ReturnModalProps) {
  const [pin, setPin] = useState('');
  const [reason, setReason] = useState('Barang cacat / tukar barang');
  const [refundMethod, setRefundMethod] = useState<'cash' | 'transfer'>('cash');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (pin.trim() !== expectedPin.trim()) {
      setError('PIN Otorisasi Owner salah. Periksa PIN di Pengaturan Toko.');
      return;
    }

    if (!reason.trim()) {
      setError('Alasan retur / void wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      if (supabase) {
        for (const item of items) {
          if (item.product_id && item.qty > 0) {
            const { data: prod } = await supabase
              .from('products')
              .select('stock')
              .eq('id', item.product_id)
              .maybeSingle();
            if (prod && typeof prod.stock === 'number') {
              await supabase
                .from('products')
                .update({ stock: prod.stock + item.qty })
                .eq('id', item.product_id);
            }
          }
        }

        const { error: retErr } = await supabase.from('transaction_returns').insert({
          transaction_id: transaction.id,
          invoice_number: transaction.invoice_number,
          reason: reason.trim(),
          refund_amount: Number(transaction.total_amount || 0),
          refund_method: refundMethod,
          authorized_by: authorizedByName,
          items: items.map((i) => ({
            product_id: i.product_id,
            product_name: i.product_name,
            qty: i.qty,
            subtotal: i.subtotal,
          })),
        });

        if (retErr) {
          throw new Error(retErr.message);
        }
      }

      onCompleted(transaction.invoice_number);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses retur.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: '480px', width: '100%' }}>
        <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 id="return-modal-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <RotateCcw size={18} /> Retur / Void Transaksi
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} disabled={submitting} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <p className="muted-text" style={{ marginTop: 0, fontSize: '0.85rem' }}>
          Invoice: <strong>{transaction.invoice_number}</strong> • Total Refund:{' '}
          <strong>{formatRupiah(transaction.total_amount)}</strong>
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="settings-form">
          <label>
            Alasan Retur / Pembatalan
            <input
              type="text"
              className="input"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={submitting}
              required
            />
          </label>

          <label>
            Metode Pengembalian Dana
            <select
              className="input"
              value={refundMethod}
              onChange={(e) => setRefundMethod(e.target.value as 'cash' | 'transfer')}
              disabled={submitting}
            >
              <option value="cash">Tunai (Laci Kasir)</option>
              <option value="transfer">Transfer Bank / QRIS</option>
            </select>
          </label>

          <label>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <KeyRound size={14} /> PIN Otorisasi Owner
            </span>
            <input
              type="password"
              className="input"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan PIN Owner (default: 123456)"
              disabled={submitting}
              required
            />
          </label>

          <div className="form-actions" style={{ marginTop: '12px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>
              Batal
            </button>
            <button type="submit" className="btn btn-danger" disabled={submitting}>
              <RotateCcw size={15} />
              <span>{submitting ? 'Memproses...' : 'Konfirmasi Retur & Pulihkan Stok'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
