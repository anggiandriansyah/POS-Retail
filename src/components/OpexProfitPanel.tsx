'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Lock, Plus, Receipt, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type { FeedbackMessage, OperationalExpense } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';

interface OpexProfitPanelProps {
  grossRevenue: number;
  estimatedCogs: number;
  transactionCount: number;
  storeName: string;
}

export default function OpexProfitPanel({
  grossRevenue,
  estimatedCogs,
  transactionCount,
  storeName,
}: OpexProfitPanelProps) {
  const { profile, user } = useAuth();
  const canUseOpex = canUseFeature(profile, 'opex_net_profit');

  const [expenses, setExpenses] = useState<OperationalExpense[]>([]);
  const [category, setCategory] = useState('Listrik & Internet');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  useEffect(() => {
    if (!canUseOpex || !isSupabaseConfigured || !supabase) return;
    let cancelled = false;
    supabase
      .from('operational_expenses')
      .select('*')
      .order('expense_date', { ascending: false })
      .limit(30)
      .then(({ data, error }) => {
        if (!cancelled && !error && Array.isArray(data)) {
          setExpenses(data as OperationalExpense[]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [canUseOpex]);

  const totalOpex = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const grossProfit = grossRevenue - estimatedCogs;
  const netProfit = grossProfit - totalOpex;

  async function handleAddExpense(e: FormEvent) {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0 || !supabase) {
      setFeedback({ type: 'error', text: 'Nominal biaya operasional harus lebih dari 0.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase
        .from('operational_expenses')
        .insert({
          category,
          description: description.trim() || null,
          amount: numAmount,
          created_by: user?.id || null,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      setExpenses((prev) => [data as OperationalExpense, ...prev]);
      setDescription('');
      setAmount('');
      setFeedback({ type: 'success', text: 'Biaya operasional berhasil dicatat.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Gagal menyimpan biaya.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteExpense(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from('operational_expenses').delete().eq('id', id);
    if (!error) {
      setExpenses((prev) => prev.filter((item) => item.id !== id));
    }
  }

  async function handleCopyDigest() {
    const digest = [
      `Ringkasan Tutup Toko - ${storeName}`,
      `Total Transaksi: ${transactionCount}`,
      `Omzet Kotor: ${formatRupiah(grossRevenue)}`,
      `Laba Kotor (sebelum Opex): ${formatRupiah(grossProfit)}`,
      `Total Biaya Operasional (Opex): ${formatRupiah(totalOpex)}`,
      `Estimasi Laba Bersih (Net Profit): ${formatRupiah(netProfit)}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(digest);
      setCopiedDigest(true);
      setTimeout(() => setCopiedDigest(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  }

  if (!canUseOpex) {
    return (
      <section className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Lock size={16} /> Biaya Operasional (Opex) & Laba Rugi Bersih
          <span className="badge badge-warning">Eksklusif Gen Gamma</span>
        </h3>
        <p className="muted-text" style={{ marginBottom: 0 }}>
          Upgrade ke paket Gen Gamma (Rp 30.000/bulan) untuk mencatat pengeluaran rutin toko (listrik, sewa, gaji) dan melihat Laba Rugi Bersih otomatis.
        </p>
      </section>
    );
  }

  return (
    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Receipt size={18} /> Biaya Operasional (Opex) & Laba Rugi Bersih
        </h3>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleCopyDigest}>
          {copiedDigest ? <Check size={14} /> : <Copy size={14} />}
          <span>{copiedDigest ? 'Ringkasan Disalin!' : 'Salin Ringkasan Tutup Toko (WA)'}</span>
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-box">
          <span className="muted-text">Laba Kotor (Gross)</span>
          <strong>{formatRupiah(grossProfit)}</strong>
        </div>
        <div className="stat-box">
          <span className="muted-text">Total Biaya Opex</span>
          <strong className="text-danger">- {formatRupiah(totalOpex)}</strong>
        </div>
        <div className="stat-box">
          <span className="muted-text">Laba Bersih (Net Profit)</span>
          <strong className={netProfit >= 0 ? 'text-success' : 'text-danger'}>
            {formatRupiah(netProfit)}
          </strong>
        </div>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleAddExpense} className="form-grid">
        <label>
          Kategori Biaya
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="Listrik & Internet">Listrik & Internet</option>
            <option value="Sewa Tempat">Sewa Tempat</option>
            <option value="Gaji Staf">Gaji Staf</option>
            <option value="Plastik & Kemasan">Plastik & Kemasan</option>
            <option value="Lain-lain">Lain-lain</option>
          </select>
        </label>
        <label>
          Nominal (Rp)
          <input
            type="number"
            className="input"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="150000"
            required
          />
        </label>
        <label className="form-field-full">
          Keterangan
          <input
            type="text"
            className="input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contoh: Bayar token listrik kasir bulan ini"
          />
        </label>
        <div className="form-field-full">
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            <Plus size={14} /> {saving ? 'Menyimpan...' : 'Catat Biaya Operasional'}
          </button>
        </div>
      </form>

      {expenses.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Kategori</th>
                <th>Keterangan</th>
                <th>Nominal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.category}</strong></td>
                  <td>{item.description || '-'}</td>
                  <td className="text-danger">- {formatRupiah(item.amount)}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleDeleteExpense(item.id)}
                      aria-label="Hapus biaya"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
