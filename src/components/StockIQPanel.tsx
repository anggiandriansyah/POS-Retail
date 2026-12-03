'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Lock, TrendingUp } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/useAuth';
import type { Product } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';

export interface StockIQPanelProps {
  products: Product[];
}

interface SoldRow {
  product_id: string | null;
  qty: number;
}

export default function StockIQPanel({ products }: StockIQPanelProps) {
  const { profile } = useAuth();
  const allowed = canUseFeature(profile, 'stock_iq');
  const [soldMap, setSoldMap] = useState<Record<string, number>>({});
  const [copiedPo, setCopiedPo] = useState(false);
  const [todayMs] = useState(() => new Date().setHours(0, 0, 0, 0));

  const loadVelocity = useCallback(async () => {
    if (!supabase || !allowed) return;
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const { data } = await supabase
      .from('transaction_items')
      .select('product_id, qty')
      .gte('created_at', since.toISOString())
      .limit(2000);
    if (data) {
      const map: Record<string, number> = {};
      for (const row of data as SoldRow[]) {
        if (!row.product_id) continue;
        map[row.product_id] = (map[row.product_id] || 0) + (Number(row.qty) || 0);
      }
      setSoldMap(map);
    }
  }, [allowed]);

  useEffect(() => {
    void loadVelocity();
  }, [loadVelocity]);

  const analysis = useMemo(() => {
    const fastMoving: Array<{ product: Product; sold30d: number; daysLeft: number }> = [];
    const deadStock: Array<{ product: Product; capitalTrapped: number }> = [];
    const nearExpiry: Array<{ product: Product; daysToExpiry: number }> = [];

    for (const p of products) {
      if (p.is_active === false) continue;
      const sold30d = soldMap[p.id] || 0;
      if (sold30d > 0) {
        const dailyVel = sold30d / 30;
        const daysLeft = dailyVel > 0 ? p.stock / dailyVel : 999;
        if (daysLeft <= 14 || p.stock <= p.min_stock) {
          fastMoving.push({ product: p, sold30d, daysLeft });
        }
      } else if (p.stock > 0) {
        deadStock.push({ product: p, capitalTrapped: p.stock * p.buy_price });
      }

      if (p.expiry_date) {
        const expMs = new Date(p.expiry_date).setHours(0, 0, 0, 0);
        const daysToExpiry = Math.ceil((expMs - todayMs) / (1000 * 60 * 60 * 24));
        if (daysToExpiry <= 30) {
          nearExpiry.push({ product: p, daysToExpiry });
        }
      }
    }

    fastMoving.sort((a, b) => a.daysLeft - b.daysLeft);
    deadStock.sort((a, b) => b.capitalTrapped - a.capitalTrapped);
    nearExpiry.sort((a, b) => a.daysToExpiry - b.daysToExpiry);

    const totalTrapped = deadStock.reduce((s, d) => s + d.capitalTrapped, 0);
    return { fastMoving, deadStock, nearExpiry, totalTrapped };
  }, [products, soldMap, todayMs]);

  async function handleCopyWaReorder() {
    const lines = [
      '*DRAFT ORDER KULAKAN (ALPHOS StockIQ)*',
      ...analysis.fastMoving.slice(0, 15).map((item) => {
        const suggestQty = Math.max(item.product.min_stock * 2, Math.ceil(item.sold30d / 2));
        return `- ${item.product.name} (Sisa: ${item.product.stock}) -> Pesan: ${suggestQty} pcs`;
      }),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedPo(true);
      setTimeout(() => setCopiedPo(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  if (!allowed) {
    return (
      <section className="card">
        <div className="section-header">
          <h2>
            <TrendingUp size={18} /> ALPHOS StockIQ (Fast-Moving & Dead Stock)
          </h2>
          <span className="pill-badge">
            <Lock size={12} /> Eksklusif Gen Gamma
          </span>
        </div>
        <p className="muted-text">
          Pantau prediksi hari habis stok barang laris, deteksi modal mengendap di dead stock, peringatan kadaluarsa H-30, serta 1-klik salin draft PO ke WA Supplier pada paket Gen Gamma.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="section-header">
        <h2>
          <TrendingUp size={18} /> ALPHOS StockIQ (Perputaran Modal & Stok)
        </h2>
        {analysis.fastMoving.length > 0 && (
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyWaReorder}>
            {copiedPo ? <Check size={14} /> : <Copy size={14} />}
            <span>{copiedPo ? 'Draft PO Tersalin!' : 'Salin Draft PO ke WA Supplier'}</span>
          </button>
        )}
      </div>

      <div className="stats-grid" style={{ marginBottom: '12px' }}>
        <div className="stat-card">
          <span className="muted-text">Barang Laris Perlu Restock</span>
          <strong>{analysis.fastMoving.length} SKU</strong>
        </div>
        <div className="stat-card">
          <span className="muted-text">Modal Mengendap (Dead Stock 30h)</span>
          <strong className="text-danger">{formatRupiah(analysis.totalTrapped)}</strong>
        </div>
        <div className="stat-card">
          <span className="muted-text">Mendekati Expired (H-30)</span>
          <strong>{analysis.nearExpiry.length} SKU</strong>
        </div>
      </div>

      {analysis.nearExpiry.length > 0 && (
        <div className="alert alert-error" style={{ marginBottom: '12px' }}>
          <AlertTriangle size={15} style={{ display: 'inline', marginRight: 6 }} />
          <strong>Peringatan Kadaluarsa:</strong>{' '}
          {analysis.nearExpiry
            .slice(0, 4)
            .map((x) => `${x.product.name} (${x.daysToExpiry <= 0 ? 'EXPIRED' : `H-${x.daysToExpiry}`})`)
            .join(', ')}
        </div>
      )}

      {analysis.deadStock.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Dead Stock (0 Terjual 30 Hari)</th>
                <th>Sisa Stok</th>
                <th>Modal Mengendap (HPP)</th>
                <th>Rekomendasi</th>
              </tr>
            </thead>
            <tbody>
              {analysis.deadStock.slice(0, 8).map((d) => (
                <tr key={d.product.id}>
                  <td><strong>{d.product.name}</strong></td>
                  <td>{d.product.stock} pcs</td>
                  <td><strong>{formatRupiah(d.capitalTrapped)}</strong></td>
                  <td><span className="pill-badge">Jadikan Promo Bundling</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
