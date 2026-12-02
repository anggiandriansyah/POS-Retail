'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Award, Lock, Plus, Trash2, Users } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/useAuth';
import type { Customer, FeedbackMessage } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';
import { recordAuditLog } from '../utils/auditLog';

export default function CustomerLoyaltyPanel() {
  const { profile } = useAuth();
  const allowed = canUseFeature(profile, 'crm_loyalty');

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const loadCustomers = useCallback(async () => {
    if (!supabase || !allowed) return;
    const { data } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setCustomers(data as Customer[]);
  }, [allowed]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  async function handleAddCustomer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !allowed) return;
    if (!name.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const { error } = await supabase.from('customers').insert({
        name: name.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
        points: 0,
        total_spent: 0,
        visit_count: 0,
      });
      if (error) throw error;
      await recordAuditLog(supabase, {
        actorName: profile?.full_name || profile?.username || 'Owner',
        actorRole: profile?.role || 'owner',
        action: 'CREATE_MEMBER',
        entity: 'customers',
        details: `Menambahkan member baru: ${name.trim()}`,
      });
      setName('');
      setPhone('');
      setEmail('');
      setFeedback({ type: 'success', text: 'Member pelanggan berhasil didaftarkan.' });
      await loadCustomers();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menambah member.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cust: Customer) {
    if (!supabase || !allowed) return;
    const { error } = await supabase.from('customers').delete().eq('id', cust.id);
    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }
    await loadCustomers();
  }

  if (!allowed) {
    return (
      <section className="card">
        <div className="section-header">
          <h2>
            <Users size={18} /> CRM, Member & Poin Loyalti
          </h2>
          <span className="pill-badge">
            <Lock size={12} /> Eksklusif Gen Beta / Gen Gamma
          </span>
        </div>
        <p className="muted-text">
          Kelola database pelanggan, riwayat kunjungan, dan sistem poin loyalti (transaksi lunas, tanpa kasbon) dengan upgrade ke paket Gen Beta atau Gen Gamma.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="section-header">
        <h2>
          <Users size={18} /> CRM, Member & Poin Loyalti
        </h2>
        <span className="pill-badge">
          <Award size={12} /> {customers.length} Member
        </span>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleAddCustomer} className="product-form" style={{ marginBottom: 14 }}>
        <div className="form-grid">
          <label>
            Nama Pelanggan *
            <input
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Siti Rahma"
              required
            />
          </label>
          <label>
            No. WhatsApp
            <input
              type="text"
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081234567890"
            />
          </label>
          <label>
            Email (Opsional)
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="pelanggan@email.com"
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            <Plus size={14} /> {saving ? 'Menyimpan...' : 'Tambah Member'}
          </button>
        </div>
      </form>

      {customers.length === 0 ? (
        <p className="muted-text">Belum ada member terdaftar. Tambahkan member agar poin belanja otomatis terakumulasi di Kasir.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama Member</th>
                <th>No. WA</th>
                <th>Poin</th>
                <th>Kunjungan</th>
                <th>Total Belanja</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.phone || '-'}</td>
                  <td><span className="pill-badge">{c.points} pts</span></td>
                  <td>{c.visit_count}x</td>
                  <td>{formatRupiah(c.total_spent)}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleDelete(c)}
                      aria-label={`Hapus member ${c.name}`}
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
