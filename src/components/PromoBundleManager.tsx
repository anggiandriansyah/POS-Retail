'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Lock, Plus, Tag, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/useAuth';
import type { FeedbackMessage, Promo, PromoType } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';
import { recordAuditLog } from '../utils/auditLog';

export default function PromoBundleManager() {
  const { profile } = useAuth();
  const allowed = canUseFeature(profile, 'auto_promo_bundle');

  const [promos, setPromos] = useState<Promo[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [promoType, setPromoType] = useState<PromoType>('voucher_percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [minPurchase, setMinPurchase] = useState('50000');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const loadPromos = useCallback(async () => {
    if (!supabase || !allowed) return;
    const { data } = await supabase
      .from('promos')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40);
    if (data) setPromos(data as Promo[]);
  }, [allowed]);

  useEffect(() => {
    void loadPromos();
  }, [loadPromos]);

  async function handleCreatePromo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !allowed || !name.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const cleanCode = code.trim().toUpperCase() || null;
      const { error } = await supabase.from('promos').insert({
        name: name.trim(),
        code: cleanCode,
        promo_type: promoType,
        discount_value: Math.max(0, Number(discountValue) || 0),
        min_purchase: Math.max(0, Number(minPurchase) || 0),
        min_qty: promoType === 'buy_x_get_y' ? 2 : 1,
        free_qty: promoType === 'buy_x_get_y' ? 1 : 0,
        is_active: true,
      });
      if (error) throw error;
      await recordAuditLog(supabase, {
        actorName: profile?.full_name || profile?.username || 'Owner',
        actorRole: profile?.role || 'owner',
        action: 'CREATE_PROMO',
        entity: 'promos',
        details: `Promo dibuat: ${name.trim()}${cleanCode ? ` (${cleanCode})` : ''}`,
      });
      setName('');
      setCode('');
      setFeedback({ type: 'success', text: 'Aturan promo berhasil disimpan dan aktif di Kasir.' });
      await loadPromos();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membuat promo.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(p: Promo) {
    if (!supabase || !allowed) return;
    await supabase.from('promos').update({ is_active: !p.is_active }).eq('id', p.id);
    await loadPromos();
  }

  async function handleDelete(p: Promo) {
    if (!supabase || !allowed) return;
    await supabase.from('promos').delete().eq('id', p.id);
    await loadPromos();
  }

  if (!allowed) {
    return (
      <section className="card">
        <div className="section-header">
          <h2>
            <Tag size={18} /> Promo Otomatis & Paket Bundling
          </h2>
          <span className="pill-badge">
            <Lock size={12} /> Eksklusif Gen Gamma
          </span>
        </div>
        <p className="muted-text">
          Buat kode voucher diskon persen/nominal, paket bundling, serta promo Beli 2 Gratis 1 secara otomatis di Kasir dengan paket Gen Gamma.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="section-header">
        <h2>
          <Tag size={18} /> Promo Otomatis & Paket Bundling
        </h2>
        <span className="pill-badge">{promos.filter((p) => p.is_active).length} Aktif</span>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleCreatePromo} className="product-form" style={{ marginBottom: 14 }}>
        <div className="form-grid">
          <label>
            Nama Promo *
            <input
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Promo Akhir Pekan 10%"
              required
            />
          </label>
          <label>
            Kode Voucher (Opsional)
            <input
              type="text"
              className="input"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="HEMAT10"
            />
          </label>
          <label>
            Tipe Promo
            <select
              className="input"
              value={promoType}
              onChange={(e) => setPromoType(e.target.value as PromoType)}
            >
              <option value="voucher_percent">Voucher Diskon (%)</option>
              <option value="voucher_nominal">Voucher Potongan (Rp)</option>
              <option value="bundle">Paket Bundling (Rp)</option>
              <option value="buy_x_get_y">Beli 2 Gratis 1 (Auto)</option>
            </select>
          </label>
          <label>
            Nilai Potongan ({promoType === 'voucher_percent' ? '%' : 'Rp'})
            <input
              type="number"
              min="0"
              className="input"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
            />
          </label>
          <label>
            Min. Belanja (Rp)
            <input
              type="number"
              min="0"
              className="input"
              value={minPurchase}
              onChange={(e) => setMinPurchase(e.target.value)}
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            <Plus size={14} /> {saving ? 'Menyimpan...' : 'Simpan Promo'}
          </button>
        </div>
      </form>

      {promos.length === 0 ? (
        <p className="muted-text">Belum ada aturan promo aktif. Buat promo baru untuk diterapkan di Kasir.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Promo</th>
                <th>Kode</th>
                <th>Tipe</th>
                <th>Potongan</th>
                <th>Min. Belanja</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {promos.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td><code>{p.code || 'AUTO'}</code></td>
                  <td>{p.promo_type}</td>
                  <td>
                    {p.promo_type === 'voucher_percent'
                      ? `${p.discount_value}%`
                      : formatRupiah(p.discount_value)}
                  </td>
                  <td>{formatRupiah(p.min_purchase)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleToggleActive(p)}
                    >
                      {p.is_active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleDelete(p)}
                      aria-label={`Hapus promo ${p.name}`}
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
