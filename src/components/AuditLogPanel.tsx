'use client';

import { useCallback, useEffect, useState } from 'react';
import { Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/useAuth';
import type { AuditLog } from '../types/pos';
import { formatDateTime } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';

export default function AuditLogPanel() {
  const { profile } = useAuth();
  const allowed = canUseFeature(profile, 'audit_log');
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);

  const loadLogs = useCallback(async () => {
    if (!supabase || !allowed) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(25);
      if (data) setLogs(data as AuditLog[]);
    } finally {
      setLoading(false);
    }
  }, [allowed]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  if (!allowed) {
    return (
      <section className="card">
        <div className="section-header">
          <h2>
            <ShieldCheck size={18} /> Audit Log Aktivitas Toko & Cabang
          </h2>
          <span className="pill-badge">
            <Lock size={12} /> Eksklusif Gen Gamma
          </span>
        </div>
        <p className="muted-text">
          Pantau rekam jejak kronologis aktivitas sensitif (retur, transfer stok antar cabang, pembuatan promo, & perubahan member) pada paket Gen Gamma.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="section-header">
        <h2>
          <ShieldCheck size={18} /> Audit Log Aktivitas Toko & Cabang
        </h2>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => void loadLogs()}
          disabled={loading}
        >
          <RefreshCw size={14} /> {loading ? 'Memuat...' : 'Segarkan'}
        </button>
      </div>

      {logs.length === 0 ? (
        <p className="muted-text">Belum ada catatan aktivitas audit yang terekam.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Cabang</th>
                <th>Pengguna</th>
                <th>Aksi</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{formatDateTime(log.created_at)}</td>
                  <td>{log.branch_name || 'Cabang Utama'}</td>
                  <td>
                    <strong>{log.actor_name}</strong> ({log.actor_role})
                  </td>
                  <td><code>{log.action}</code></td>
                  <td>{log.details || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
