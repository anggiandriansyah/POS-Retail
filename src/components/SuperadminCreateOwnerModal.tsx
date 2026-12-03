'use client';

import { useEffect, useState } from 'react';
import { X, ShieldCheck, UserPlus } from 'lucide-react';
import type { Profile } from '../types/pos';
import { supabase } from '../lib/supabaseClient';

interface SuperadminCreateOwnerModalProps {
  currentProfile: Profile | null;
  onClose: () => void;
  onCreated: () => void;
}

export default function SuperadminCreateOwnerModal({
  currentProfile,
  onClose,
  onCreated,
}: SuperadminCreateOwnerModalProps) {
  const [storeName, setStoreName] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [packageTier, setPackageTier] = useState<'gen_alpha' | 'gen_beta' | 'gen_gamma'>('gen_gamma');
  const [durationMode, setDurationMode] = useState<
    'trial_custom' | 'monthly' | 'yearly' | 'custom_date' | 'lifetime'
  >('trial_custom');
  const [trialDays, setTrialDays] = useState('30');
  const [customExpiresAt, setCustomExpiresAt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  // Strict UI guard: only superadmin may see or submit this modal
  if (!currentProfile || currentProfile.role !== 'superadmin') {
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (password.length < 8) {
      setErrorMsg('Password awal minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const sessionRes = supabase ? await supabase.auth.getSession() : null;
      const accessToken = sessionRes?.data.session?.access_token;
      if (!accessToken) {
        throw new Error('Sesi Superadmin tidak ditemukan. Silakan login ulang.');
      }

      const res = await fetch('/api/superadmin/create-owner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          storeName: storeName.trim(),
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          username: username.trim().toLowerCase(),
          password,
          packageTier,
          durationMode: packageTier === 'gen_alpha' ? 'lifetime' : durationMode,
          trialDays: Number(trialDays) || 30,
          customExpiresAt: customExpiresAt || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat akun Owner.');
      }

      onCreated();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat akun Owner.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saCreateOwnerTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: '640px', width: '95%' }}>
        <div className="modal-header">
          <div>
            <h3 id="saCreateOwnerTitle" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <UserPlus size={18} aria-hidden="true" />
              <span>Buat Akun Owner Baru</span>
            </h3>
            <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.82rem' }}>
              Eksklusif Superadmin: daftarkan akun Owner, pilih paket, dan tentukan masa aktif bebas.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body" style={{ display: 'grid', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <div className="field">
              <label htmlFor="saCreateStore">Nama Toko</label>
              <input
                id="saCreateStore"
                className="input"
                type="text"
                required
                placeholder="Contoh: Toko Sembako Berkah"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="saCreateName">Nama Lengkap Owner</label>
              <input
                id="saCreateName"
                className="input"
                type="text"
                required
                placeholder="Contoh: Budi Santoso"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="saCreateEmail">Email</label>
              <input
                id="saCreateEmail"
                className="input"
                type="email"
                required
                placeholder="nama@toko.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="saCreatePhone">No. Telepon / WhatsApp</label>
              <input
                id="saCreatePhone"
                className="input"
                type="tel"
                required
                placeholder="Contoh: 081234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="saCreateUsername">Username</label>
              <input
                id="saCreateUsername"
                className="input"
                type="text"
                required
                placeholder="Contoh: budi123 (huruf kecil & angka)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="saCreateTier">Paket yang Dibukakan</label>
              <select
                id="saCreateTier"
                className="input"
                value={packageTier}
                onChange={(e) =>
                  setPackageTier(e.target.value as 'gen_alpha' | 'gen_beta' | 'gen_gamma')
                }
              >
                <option value="gen_alpha">Gen Alpha (Paket dasar gratis)</option>
                <option value="gen_beta">Gen Beta (Pro ritel 1 cabang)</option>
                <option value="gen_gamma">Gen Gamma (Enterprise multi-cabang)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="saCreatePass">Password Awal</label>
              <input
                id="saCreatePass"
                className="input"
                type="password"
                required
                minLength={8}
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="saCreatePassConfirm">Konfirmasi Password</label>
              <input
                id="saCreatePassConfirm"
                className="input"
                type="password"
                required
                minLength={8}
                placeholder="Ketik ulang password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          {packageTier !== 'gen_alpha' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div className="field">
                <label htmlFor="saCreateDuration">Skema Masa Aktif</label>
                <select
                  id="saCreateDuration"
                  className="input"
                  value={durationMode}
                  onChange={(e) =>
                    setDurationMode(
                      e.target.value as 'trial_custom' | 'monthly' | 'yearly' | 'custom_date' | 'lifetime'
                    )
                  }
                >
                  <option value="trial_custom">Uji coba (Trial custom hari)</option>
                  <option value="monthly">Langganan 1 Bulan (30 hari)</option>
                  <option value="yearly">Langganan 1 Tahun (365 hari)</option>
                  <option value="custom_date">Pilih tanggal berakhir custom</option>
                  <option value="lifetime">Aktif Selamanya (Lifetime)</option>
                </select>
              </div>

              {durationMode === 'trial_custom' && (
                <div className="field">
                  <label htmlFor="saCreateTrialDays">Durasi Uji Coba (Hari)</label>
                  <input
                    id="saCreateTrialDays"
                    className="input"
                    type="number"
                    min={1}
                    max={365}
                    value={trialDays}
                    onChange={(e) => setTrialDays(e.target.value)}
                  />
                </div>
              )}

              {durationMode === 'custom_date' && (
                <div className="field">
                  <label htmlFor="saCreateCustomDate">Tanggal Berakhir</label>
                  <input
                    id="saCreateCustomDate"
                    className="input"
                    type="date"
                    required
                    value={customExpiresAt}
                    onChange={(e) => setCustomExpiresAt(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}

          <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <ShieldCheck size={15} aria-hidden="true" />
              <span>{submitting ? 'Membuat akun...' : 'Buat Akun Owner'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
