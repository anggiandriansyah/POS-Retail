'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Lock, PackageCheck, Plus, Truck } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type { FeedbackMessage, Product, PurchaseOrder, Supplier } from '../types/pos';
import { formatDateTime, formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';

interface SupplierPurchaseManagerProps {
  products: Product[];
  onRefreshProducts: () => Promise<void> | void;
}

export default function SupplierPurchaseManager({
  products,
  onRefreshProducts,
}: SupplierPurchaseManagerProps) {
  const { profile, user } = useAuth();
  const canManageSupplier = canUseFeature(profile, 'supplier_po_hpp');

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supAddress, setSupAddress] = useState('');
  const [savingSup, setSavingSup] = useState(false);

  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [poQty, setPoQty] = useState('10');
  const [poUnitCost, setPoUnitCost] = useState('');
  const [savingPo, setSavingPo] = useState(false);

  useEffect(() => {
    if (!canManageSupplier || !isSupabaseConfigured || !supabase) return;
    let cancelled = false;

    Promise.all([
      supabase.from('suppliers').select('*').order('name', { ascending: true }),
      supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }).limit(20),
    ]).then(([supRes, poRes]) => {
      if (cancelled) return;
      if (!supRes.error && Array.isArray(supRes.data)) {
        setSuppliers(supRes.data as Supplier[]);
      }
      if (!poRes.error && Array.isArray(poRes.data)) {
        setOrders(poRes.data as PurchaseOrder[]);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [canManageSupplier]);

  async function handleAddSupplier(e: FormEvent) {
    e.preventDefault();
    if (!supName.trim() || !supabase) return;
    setSavingSup(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase
        .from('suppliers')
        .insert({
          name: supName.trim(),
          phone: supPhone.trim() || null,
          address: supAddress.trim() || null,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      setSuppliers((prev) => [...prev, data as Supplier]);
      setSupName('');
      setSupPhone('');
      setSupAddress('');
      setFeedback({ type: 'success', text: 'Supplier berhasil ditambahkan.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Gagal menambah supplier.' });
    } finally {
      setSavingSup(false);
    }
  }

  async function handleReceivePo(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const product = products.find((p) => p.id === selectedProductId);
    const qty = Number(poQty);
    const unitCost = Number(poUnitCost);

    if (!product || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(unitCost) || unitCost < 0) {
      setFeedback({ type: 'error', text: 'Pilih produk, jumlah kulakan (> 0), dan harga beli satuan yang valid.' });
      return;
    }

    const supplier = suppliers.find((s) => s.id === selectedSupplierId);
    const supplierName = supplier?.name || 'Supplier Umum';
    const poNumber = `PO-${Date.now().toString().slice(-6)}`;
    const totalCost = qty * unitCost;

    setSavingPo(true);
    setFeedback(null);
    try {
      // Weighted Average Cost (HPP Rata-Rata Otomatis)
      const currentStock = Math.max(0, Number(product.stock || 0));
      const currentCost = Math.max(0, Number(product.buy_price || 0));
      const newStock = currentStock + qty;
      const newAvgCost =
        newStock > 0
          ? Math.round(((currentStock * currentCost) + (qty * unitCost)) / newStock)
          : unitCost;

      const { error: prodErr } = await supabase
        .from('products')
        .update({ stock: newStock, buy_price: newAvgCost })
        .eq('id', product.id);
      if (prodErr) throw new Error(prodErr.message);

      const { data: poData, error: poErr } = await supabase
        .from('purchase_orders')
        .insert({
          po_number: poNumber,
          supplier_id: supplier?.id || null,
          supplier_name: supplierName,
          items: [{ product_id: product.id, product_name: product.name, qty, unit_cost: unitCost, subtotal: totalCost }],
          total_cost: totalCost,
          status: 'RECEIVED',
          created_by: user?.id || null,
        })
        .select('*')
        .single();
      if (poErr) throw new Error(poErr.message);

      setOrders((prev) => [poData as PurchaseOrder, ...prev]);
      setPoQty('10');
      setPoUnitCost('');
      await onRefreshProducts();
      setFeedback({
        type: 'success',
        text: `Kulakan ${poNumber} diterima! Stok ${product.name} menjadi ${newStock} & HPP rata-rata diperbarui ke ${formatRupiah(newAvgCost)}.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Gagal memproses kulakan.' });
    } finally {
      setSavingPo(false);
    }
  }

  if (!canManageSupplier) {
    return (
      <section className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Lock size={16} /> Manajemen Supplier, PO & HPP Otomatis
          <span className="badge badge-warning">Eksklusif Gen Gamma</span>
        </h3>
        <p className="muted-text" style={{ marginBottom: 0 }}>
          Upgrade ke paket Gen Gamma (Rp 30.000/bulan) untuk mencatat daftar supplier, surat PO kulakan, dan perhitungan otomatis HPP rata-rata barang masuk.
        </p>
      </section>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <div className="form-grid" style={{ alignItems: 'start' }}>
        <section className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Truck size={16} /> Tambah Supplier
          </h3>
          <form onSubmit={handleAddSupplier} className="settings-form">
            <label>
              Nama Supplier / Distributor
              <input
                type="text"
                className="input"
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="PT Sumber Makmur"
                required
              />
            </label>
            <label>
              No. WhatsApp / Telepon
              <input
                type="text"
                className="input"
                value={supPhone}
                onChange={(e) => setSupPhone(e.target.value)}
                placeholder="0812..."
              />
            </label>
            <label>
              Alamat
              <input
                type="text"
                className="input"
                value={supAddress}
                onChange={(e) => setSupAddress(e.target.value)}
                placeholder="Gudang / Kota"
              />
            </label>
            <button type="submit" className="btn btn-outline btn-sm" disabled={savingSup}>
              <Plus size={14} /> Simpan Supplier
            </button>
          </form>
        </section>

        <section className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PackageCheck size={16} /> Terima Stok Kulakan (PO & HPP Otomatis)
          </h3>
          <form onSubmit={handleReceivePo} className="settings-form">
            <label>
              Supplier
              <select
                className="input"
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
              >
                <option value="">-- Supplier Umum --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Produk yang Masuk
              <select
                className="input"
                value={selectedProductId}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  const found = products.find((p) => p.id === e.target.value);
                  if (found) setPoUnitCost(String(found.buy_price));
                }}
                required
              >
                <option value="">-- Pilih Produk --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stok: {p.stock} | HPP: {formatRupiah(p.buy_price)})
                  </option>
                ))}
              </select>
            </label>
            <div className="form-grid">
              <label>
                Qty Masuk
                <input
                  type="number"
                  className="input"
                  min={1}
                  value={poQty}
                  onChange={(e) => setPoQty(e.target.value)}
                  required
                />
              </label>
              <label>
                Harga Beli Baru / Unit (Rp)
                <input
                  type="number"
                  className="input"
                  min={0}
                  value={poUnitCost}
                  onChange={(e) => setPoUnitCost(e.target.value)}
                  required
                />
              </label>
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingPo}>
              <PackageCheck size={14} /> {savingPo ? 'Memproses...' : 'Terima Barang & Hitung HPP Rata-rata'}
            </button>
          </form>
        </section>
      </div>

      {orders.length > 0 && (
        <section className="card">
          <h3 style={{ marginTop: 0 }}>Riwayat Kulakan / PO Terbaru</h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>No. PO</th>
                  <th>Supplier</th>
                  <th>Total Pembelian</th>
                  <th>Status</th>
                  <th>Tanggal</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((po) => (
                  <tr key={po.id}>
                    <td><code>{po.po_number}</code></td>
                    <td>{po.supplier_name}</td>
                    <td><strong>{formatRupiah(po.total_cost)}</strong></td>
                    <td><span className="badge badge-success">{po.status}</span></td>
                    <td>{formatDateTime(po.created_at, 'id')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
