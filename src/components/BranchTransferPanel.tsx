'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowRightLeft, Building2, Lock, Plus } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/useAuth';
import type { Branch, BranchStockTransfer, FeedbackMessage, Product } from '../types/pos';
import { formatDateTime } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';
import { recordAuditLog } from '../utils/auditLog';

export interface BranchTransferPanelProps {
  products: Product[];
  onProductsChanged: () => Promise<void>;
}

export default function BranchTransferPanel({
  products,
  onProductsChanged,
}: BranchTransferPanelProps) {
  const { profile } = useAuth();
  const allowed = canUseFeature(profile, 'multi_branch_transfer');

  const [branches, setBranches] = useState<Branch[]>([]);
  const [transfers, setTransfers] = useState<BranchStockTransfer[]>([]);
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchAddr, setBranchAddr] = useState('');

  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('5');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const loadData = useCallback(async () => {
    if (!supabase || !allowed) return;
    const [bRes, tRes] = await Promise.all([
      supabase.from('branches').select('*').order('is_default', { ascending: false }),
      supabase
        .from('branch_stock_transfers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(15),
    ]);
    if (bRes.data) {
      const list = bRes.data as Branch[];
      setBranches(list);
      if (list.length > 0 && !fromId) setFromId(list[0].id);
      if (list.length > 1 && !toId) setToId(list[1].id);
    }
    if (tRes.data) setTransfers(tRes.data as BranchStockTransfer[]);
  }, [allowed, fromId, toId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAddBranch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !allowed || !branchName.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const cleanCode = branchCode.trim().toUpperCase() || `BR-${branches.length + 1}`;
      const { error } = await supabase.from('branches').insert({
        name: branchName.trim(),
        code: cleanCode,
        address: branchAddr.trim() || null,
        is_default: branches.length === 0,
        is_active: true,
      });
      if (error) throw error;
      await recordAuditLog(supabase, {
        branchName: branchName.trim(),
        actorName: profile?.full_name || profile?.username || 'Owner',
        actorRole: profile?.role || 'owner',
        action: 'CREATE_BRANCH',
        entity: 'branches',
        details: `Menambahkan cabang baru: ${branchName.trim()} (${cleanCode})`,
      });
      setBranchName('');
      setBranchCode('');
      setBranchAddr('');
      setFeedback({ type: 'success', text: 'Cabang baru berhasil ditambahkan.' });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menambah cabang.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTransfer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !allowed) return;
    const fromB = branches.find((b) => b.id === fromId);
    const toB = branches.find((b) => b.id === toId);
    const prod = products.find((p) => p.id === productId);
    const qtyNum = parseInt(qty, 10) || 0;

    if (!fromB || !toB || fromB.id === toB.id) {
      setFeedback({ type: 'error', text: 'Pilih cabang asal dan cabang tujuan yang berbeda.' });
      return;
    }
    if (!prod || qtyNum <= 0) {
      setFeedback({ type: 'error', text: 'Pilih produk dan jumlah transfer yang valid.' });
      return;
    }
    if (qtyNum > prod.stock) {
      setFeedback({ type: 'error', text: `Stok "${prod.name}" tidak cukup (tersisa ${prod.stock}).` });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const { error: tErr } = await supabase.from('branch_stock_transfers').insert({
        from_branch_id: fromB.id,
        from_branch_name: fromB.name,
        to_branch_id: toB.id,
        to_branch_name: toB.name,
        product_id: prod.id,
        product_name: prod.name,
        qty: qtyNum,
        note: note.trim() || `Transfer stok ${fromB.code} ke ${toB.code}`,
        created_by: profile?.full_name || profile?.username || 'Owner',
      });
      if (tErr) throw tErr;

      await supabase
        .from('products')
        .update({ stock: Math.max(0, prod.stock - qtyNum) })
        .eq('id', prod.id);

      await recordAuditLog(supabase, {
        branchName: fromB.name,
        actorName: profile?.full_name || profile?.username || 'Owner',
        actorRole: profile?.role || 'owner',
        action: 'BRANCH_STOCK_TRANSFER',
        entity: 'branch_stock_transfers',
        details: `Transfer ${qtyNum}x ${prod.name} dari ${fromB.name} ke ${toB.name}`,
      });

      setNote('');
      setFeedback({
        type: 'success',
        text: `Transfer ${qtyNum}x "${prod.name}" dari ${fromB.name} ke ${toB.name} berhasil dicatat.`,
      });
      await onProductsChanged();
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memproses transfer stok.',
      });
    } finally {
      setSaving(false);
    }
  }

  if (!allowed) {
    return (
      <section className="card">
        <div className="section-header">
          <h2>
            <Building2 size={18} /> Multi-Outlet / Cabang & Transfer Stok
          </h2>
          <span className="pill-badge">
            <Lock size={12} /> Eksklusif Gen Gamma
          </span>
        </div>
        <p className="muted-text">
          Kelola banyak cabang outlet dalam 1 akun Owner dan catat mutasi transfer stok antar cabang dengan paket Gen Gamma.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="section-header">
        <h2>
          <Building2 size={18} /> Multi-Outlet / Cabang & Transfer Stok
        </h2>
        <span className="pill-badge">{branches.length} Cabang</span>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleAddBranch} className="product-form" style={{ marginBottom: 14 }}>
        <div className="form-grid">
          <label>
            Nama Cabang Baru *
            <input
              type="text"
              className="input"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="Contoh: Cabang Bandung Utara"
              required
            />
          </label>
          <label>
            Kode Cabang
            <input
              type="text"
              className="input"
              value={branchCode}
              onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
              placeholder="BDG-02"
            />
          </label>
          <label>
            Alamat Cabang
            <input
              type="text"
              className="input"
              value={branchAddr}
              onChange={(e) => setBranchAddr(e.target.value)}
              placeholder="Jl. Dago No. 10"
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-outline btn-sm" disabled={saving}>
            <Plus size={14} /> Tambah Cabang
          </button>
        </div>
      </form>

      <form onSubmit={handleTransfer} className="product-form" style={{ marginBottom: 14 }}>
        <div className="form-grid">
          <label>
            Dari Cabang
            <select className="input" value={fromId} onChange={(e) => setFromId(e.target.value)}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </label>
          <label>
            Ke Cabang Tujuan
            <select className="input" value={toId} onChange={(e) => setToId(e.target.value)}>
              <option value="">Pilih cabang tujuan...</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </label>
          <label>
            Produk
            <select
              className="input"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              required
            >
              <option value="">Pilih produk...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stok: {p.stock})
                </option>
              ))}
            </select>
          </label>
          <label>
            Jumlah Transfer
            <input
              type="number"
              min="1"
              className="input"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              required
            />
          </label>
          <label>
            Catatan
            <input
              type="text"
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Restock mingguan cabang"
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            <ArrowRightLeft size={14} /> Kirim Transfer Stok
          </button>
        </div>
      </form>

      {transfers.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Produk</th>
                <th>Qty</th>
                <th>Dari</th>
                <th>Tujuan</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map((t) => (
                <tr key={t.id}>
                  <td>{formatDateTime(t.created_at)}</td>
                  <td><strong>{t.product_name}</strong></td>
                  <td>{t.qty}</td>
                  <td>{t.from_branch_name}</td>
                  <td>{t.to_branch_name}</td>
                  <td>{t.note || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
