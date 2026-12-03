'use client';

import { useEffect, useState } from 'react';
import { X, Save } from 'lucide-react';
import type { BillingCycle, Profile, SubscriptionStatus } from '../types/pos';
import { supabase } from '../lib/supabaseClient';

interface SuperadminEditTenantModalProps {
  currentProfile: Profile | null;
  tenant: Profile;
  onClose: () => void;
  onSaved: () => void;
}

export default function SuperadminEditTenantModal({
  currentProfile,
  tenant,
  onClose,
  onSaved,
}: SuperadminEditTenantModalProps) {
  const [tier, setTier] = useState<'gen_alpha' | 'gen_beta' | 'gen_gamma'>(
    tenant.subscription_tier === 'gen_gamma'
      ? 'gen_gamma'
      : tenant.subscription_tier === 'gen_beta'
        ? 'gen_beta'
        : 'gen_alpha'
  );
  const [status, setStatus] = useState<SubscriptionStatus>(
    (tenant.subscription_status as SubscriptionStatus) || 'active'
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    (tenant.billing_cycle as BillingCycle) || 'monthly'
  );
  const [expiresDate, setExpiresDate] = useState(() => {
    const raw = tenant.subscription_expires_at || tenant.trial_ends_at;
    return raw ? raw.slice(0, 10) : '';
  });
  const [isActive, setIsActive] = useState(tenant.is_active !== false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  if (!currentProfile || currentProfile.role !== 'superadmin') {
    return null;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const sessionRes = supabase ? await supabase.auth.getSession() : null;
      const accessToken = sessionRes?.data.session?.access_token;
      if (!accessToken) throw new Error('Sesi Superadmin tidak ditemukan.');

      const expiresIso =
        billingCycle === 'lifetime' || tier === 'gen_alpha' || !expiresDate
          ? null
          : new Date(`${expiresDate}T23:59:59.000Z`).toISOString();

      const res = await fetch('/api/superadmin/update-tenant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          targetOwnerId: tenant.id,
          tier,
          status: tier === 'gen_alpha' ? 'free' : status,
          billingCycle: tier === 'gen_alpha' ? 'free' : billingCycle,
          expiresAt: expiresIso,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan perubahan paket tenant.');
      onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saEditTenantTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: '480px', width: '95%' }}>
        <div className="modal-header">
          <div>
            <h3 id="saEditTenantTitle" style={{ margin: 0 }}>
              Atur Paket & Masa Aktif Tenant
            </h3>
            <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.82rem' }}>
              {tenant.store_name || tenant.full_name} ({tenant.email || tenant.username})
            </p>
          </div>
          <button type="button" className="btn btn-outline" onClick={onClose} aria-label="Tutup">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="modal-body" style={{ display: 'grid', gap: '12px' }}>
          <div className="field">
            <label htmlFor="editTenantTier">Tingkat Paket</label>
            <select
              id="editTenantTier"
              className="input"
              value={tier}
              onChange={(e) => setTier(e.target.value as 'gen_alpha' | 'gen_beta' | 'gen_gamma')}
            >
              <option value="gen_alpha">Gen Alpha (Gratis)</option>
              <option value="gen_beta">Gen Beta (Pro)</option>
              <option value="gen_gamma">Gen Gamma (Enterprise)</option>
            </select>
          </div>

          {tier !== 'gen_alpha' && (
            <>
              <div className="field">
                <label htmlFor="editTenantStatus">Status Langganan</label>
                <select
                  id="editTenantStatus"
                  className="input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
                >
                  <option value="active">Aktif Berbayar</option>
                  <option value="trial">Uji Coba (Trial)</option>
                  <option value="grace">Masa Tenggang (H+3)</option>
                  <option value="free">Gratis (Gen Alpha)</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="editTenantCycle">Siklus Tagihan</label>
                <select
                  id="editTenantCycle"
                  className="input"
                  value={billingCycle}
                  onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                >
                  <option value="monthly">Bulanan</option>
                  <option value="yearly">Tahunan</option>
                  <option value="lifetime">Selamanya (Lifetime)</option>
                </select>
              </div>

              {billingCycle !== 'lifetime' && (
                <div className="field">
                  <label htmlFor="editTenantExpires">Tanggal Berakhir</label>
                  <input
                    id="editTenantExpires"
                    type="date"
                    className="input"
                    value={expiresDate}
                    onChange={(e) => setExpiresDate(e.target.value)}
                  />
                </div>
              )}
            </>
          )}

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem' }}>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <span>Akun diizinkan login (Aktif)</span>
          </label>

          {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}

          <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} aria-hidden="true" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
