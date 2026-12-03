'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Lock, ShieldAlert } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/useAuth';
import type { Shift, Transaction } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';

export interface StaffTrustPanelProps {
  transactions: Transaction[];
}

interface StaffRow {
  name: string;
  txCount: number;
  revenue: number;
  basketSize: number;
  totalDiscount: number;
  shiftDiscrepancy: number;
}

export default function StaffTrustPanel({ transactions }: StaffTrustPanelProps) {
  const { profile } = useAuth();
  const allowed = canUseFeature(profile, 'staff_trust');
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [bonusRate, setBonusRate] = useState('1');

  const loadShifts = useCallback(async () => {
    if (!supabase || !allowed) return;
    const { data } = await supabase
      .from('shifts')
      .select('*, cashier:profiles(full_name)')
      .eq('status', 'CLOSED')
      .order('closed_at', { ascending: false })
      .limit(100);
    if (data) setShifts(data as Shift[]);
  }, [allowed]);

  useEffect(() => {
    void loadShifts();
  }, [loadShifts]);

  const scorecard = useMemo<StaffRow[]>(() => {
    const map = new Map<string, StaffRow>();

    for (const tx of transactions) {
      const name = tx.cashier_name?.trim() || 'Kasir';
      const cur = map.get(name) || {
        name,
        txCount: 0,
        revenue: 0,
        basketSize: 0,
        totalDiscount: 0,
        shiftDiscrepancy: 0,
      };
      cur.txCount += 1;
      cur.revenue += Number(tx.total_amount) || 0;
      cur.totalDiscount += Number(tx.discount_amount) || 0;
      map.set(name, cur);
    }

    for (const sh of shifts) {
      const name = sh.cashier?.full_name?.trim() || 'Kasir';
      const cur = map.get(name) || {
        name,
        txCount: 0,
        revenue: 0,
        basketSize: 0,
        totalDiscount: 0,
        shiftDiscrepancy: 0,
      };
      cur.shiftDiscrepancy += Number(sh.discrepancy) || 0;
      map.set(name, cur);
    }

    return Array.from(map.values())
      .map((row) => ({
        ...row,
        basketSize: row.txCount > 0 ? Math.round(row.revenue / row.txCount) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [shifts, transactions]);

  if (!allowed) {
    return (
      <section className="card">
        <div className="section-header">
          <h2>
            <Award size={18} /> ALPHOS StaffTrust (Rapor Performa & Integritas Kasir)
          </h2>
          <span className="pill-badge">
            <Lock size={12} /> Eksklusif Gen Gamma
          </span>
        </div>
        <p className="muted-text">
          Pantau omzet, rata-rata nilai struk (basket size), diskon manual, selisih laci shift, dan simulasi insentif per kasir pada paket Gen Gamma.
        </p>
      </section>
    );
  }

  const pct = Math.max(0, Math.min(20, Number(bonusRate) || 0));

  return (
    <section className="card">
      <div className="section-header">
        <h2>
          <Award size={18} /> ALPHOS StaffTrust (Rapor Performa & Integritas Kasir)
        </h2>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}>
          <span>Simulasi Bonus (%):</span>
          <input
            type="number"
            min="0"
            max="20"
            step="0.5"
            className="input"
            style={{ width: '70px', padding: '4px 8px' }}
            value={bonusRate}
            onChange={(e) => setBonusRate(e.target.value)}
          />
        </label>
      </div>

      {scorecard.length === 0 ? (
        <p className="muted-text">Belum ada data transaksi atau shift tertutup untuk ditampilkan pada rapor kasir.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama Kasir</th>
                <th>Transaksi</th>
                <th>Total Omzet</th>
                <th>Rata-rata Struk</th>
                <th>Diskon Manual</th>
                <th>Selisih Kas Shift</th>
                <th>Estimasi Bonus ({pct}%)</th>
              </tr>
            </thead>
            <tbody>
              {scorecard.map((row) => (
                <tr key={row.name}>
                  <td><strong>{row.name}</strong></td>
                  <td>{row.txCount}x</td>
                  <td><strong>{formatRupiah(row.revenue)}</strong></td>
                  <td>{formatRupiah(row.basketSize)}</td>
                  <td>{formatRupiah(row.totalDiscount)}</td>
                  <td>
                    <span className={row.shiftDiscrepancy < 0 ? 'text-danger' : 'text-success'}>
                      {row.shiftDiscrepancy < 0 && <ShieldAlert size={13} style={{ display: 'inline', marginRight: 4 }} />}
                      {formatRupiah(row.shiftDiscrepancy)}
                    </span>
                  </td>
                  <td><strong>{formatRupiah(Math.round((row.revenue * pct) / 100))}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
