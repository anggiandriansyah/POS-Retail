'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { ArrowDownCircle, ArrowUpCircle, Barcode, Edit2, FileSpreadsheet, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { useThemeLang } from '../contexts/useThemeLang';
import { supabase } from '../lib/supabaseClient';
import type { FeedbackMessage, Product } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';
import { evaluatePriceShield } from '../utils/priceShield';
import BarcodeLabelModal from './BarcodeLabelModal';
import BarcodeScanner from './BarcodeScanner';
import BranchTransferPanel from './BranchTransferPanel';
import BulkProductImportModal from './BulkProductImportModal';
import PromoBundleManager from './PromoBundleManager';
import StockOpnamePanel from './StockOpnamePanel';
import SupplierPurchaseManager from './SupplierPurchaseManager';

interface ProductFormState {
  id: string | null;
  barcode: string;
  name: string;
  category: string;
  buy_price: string;
  sell_price: string;
  stock: string;
  min_stock: string;
  variants_text: string;
  units_text: string;
  wholesale_text: string;
  expiry_date: string;
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  barcode: '',
  name: '',
  category: 'Umum',
  buy_price: '',
  sell_price: '',
  stock: '',
  min_stock: '5',
  variants_text: '',
  units_text: '',
  wholesale_text: '',
  expiry_date: '',
};

function parseVariantsInput(raw: string) {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry, idx) => {
      const [namePart, deltaPart] = entry.split(':').map((x) => x.trim());
      return {
        id: `var-${idx + 1}`,
        name: namePart,
        price_delta: Number(deltaPart) || 0,
      };
    })
    .filter((v) => v.name.length > 0);
}

function parseUnitsInput(raw: string) {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry, idx) => {
      const [left, pricePart] = entry.split(':').map((x) => x.trim());
      const [namePart, multPart] = (left || '').split('=').map((x) => x.trim());
      const multiplier = Math.max(1, parseInt(multPart || '1', 10) || 1);
      const price = Math.max(0, Number(pricePart) || 0);
      return { id: `unit-${idx + 1}`, name: namePart, multiplier, price };
    })
    .filter((u) => u.name.length > 0 && u.price > 0);
}

function parseWholesaleInput(raw: string) {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const [qtyPart, pricePart] = entry.split(':').map((x) => x.trim());
      return {
        min_qty: Math.max(2, parseInt(qtyPart || '0', 10) || 0),
        unit_price: Math.max(0, Number(pricePart) || 0),
      };
    })
    .filter((t) => t.min_qty >= 2 && t.unit_price > 0)
    .sort((a, b) => a.min_qty - b.min_qty);
}

export interface InventoryManagerProps {
  products: Product[];
  onProductsChanged: () => Promise<void>;
}

export default function InventoryManager({
  products,
  onProductsChanged,
}: InventoryManagerProps) {
  const { profile } = useAuth();
  const { dict } = useThemeLang();
  void dict;
  const canPrintBarcode = canUseFeature(profile, 'barcode_labels');
  const canUseVariants = canUseFeature(profile, 'product_variants');
  const canUseWholesale = canUseFeature(profile, 'multi_unit_wholesale');
  const canBulkImport = canUseFeature(profile, 'bulk_csv_import');
  const canUseExpiry = canUseFeature(profile, 'expiry_alert');
  const canPriceShield = canUseFeature(profile, 'price_shield');
  const [shieldRoundingStep, setShieldRoundingStep] = useState<500 | 1000>(500);
  const [labelProduct, setLabelProduct] = useState<Product | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const priceShield = evaluatePriceShield(
    Number(form.buy_price) || 0,
    Number(form.sell_price) || 0,
    15,
    shieldRoundingStep
  );
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  // State untuk Scan Mutasi Stok (Kurangi / Tambah Stok)
  const [stockMode, setStockMode] = useState<'out' | 'in'>('out');
  const [scannedProduct, setScannedProduct] = useState<Product | null>(null);
  const [notFoundBarcode, setNotFoundBarcode] = useState('');
  const [adjustQty, setAdjustQty] = useState('1');
  const [adjustNote, setAdjustNote] = useState('Rusak / Kadaluarsa');
  const [adjusting, setAdjusting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    );
  }, [products, search]);

  function handleScanForStock(barcode: string) {
    const found = products.find(
      (p) => p.barcode.toLowerCase() === barcode.toLowerCase()
    );
    if (!found) {
      setScannedProduct(null);
      setNotFoundBarcode(barcode);
      setFeedback({
        type: 'error',
        text: `Barcode "${barcode}" belum terdaftar. Anda bisa langsung mendaftarkannya sebagai produk baru.`,
      });
      return;
    }
    setNotFoundBarcode('');
    setScannedProduct(found);
    setFeedback(null);
  }

  async function handleStockAdjustment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!scannedProduct || !supabase) return;

    const qtyNum = parseInt(adjustQty, 10);
    if (!qtyNum || qtyNum <= 0) {
      setFeedback({ type: 'error', text: 'Jumlah harus lebih dari 0.' });
      return;
    }

    if (stockMode === 'out' && qtyNum > scannedProduct.stock) {
      setFeedback({
        type: 'error',
        text: `Stok "${scannedProduct.name}" hanya tersisa ${scannedProduct.stock}.`,
      });
      return;
    }

    setAdjusting(true);
    try {
      const delta = stockMode === 'out' ? -qtyNum : qtyNum;
      const nextStock = scannedProduct.stock + delta;

      const { error: updateErr } = await supabase
        .from('products')
        .update({ stock: nextStock })
        .eq('id', scannedProduct.id);

      if (updateErr) throw updateErr;

      const { error: logErr } = await supabase.from('stock_logs').insert({
        product_id: scannedProduct.id,
        type: stockMode,
        qty: delta,
        note: adjustNote.trim() || (stockMode === 'out' ? 'Pengurangan stok' : 'Restock barang'),
      });

      if (logErr) throw logErr;

      setFeedback({
        type: 'success',
        text: `Stok "${scannedProduct.name}" berhasil diperbarui menjadi ${nextStock} pcs.`,
      });
      setScannedProduct({ ...scannedProduct, stock: nextStock });
      setAdjustQty('1');
      await onProductsChanged();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setFeedback({ type: 'error', text: `Gagal update stok: ${message}` });
    } finally {
      setAdjusting(false);
    }
  }

  async function handleSaveProduct(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setFeedback(null);

    const payload = {
      barcode: form.barcode.trim(),
      name: form.name.trim(),
      category: form.category.trim() || 'Umum',
      buy_price: Number(form.buy_price) || 0,
      sell_price: Number(form.sell_price) || 0,
      stock: parseInt(form.stock, 10) || 0,
      min_stock: parseInt(form.min_stock, 10) || 5,
      ...(canUseVariants ? { variants: parseVariantsInput(form.variants_text) } : {}),
      ...(canUseWholesale
        ? {
            units: parseUnitsInput(form.units_text),
            wholesale_tiers: parseWholesaleInput(form.wholesale_text),
          }
        : {}),
      ...(canUseExpiry ? { expiry_date: form.expiry_date.trim() || null } : {}),
    };

    try {
      if (form.id) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', form.id);
        if (error) throw error;
        setFeedback({ type: 'success', text: `Produk "${payload.name}" diperbarui.` });
      } else {
        const { data: created, error } = await supabase
          .from('products')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;

        if (payload.stock > 0 && created) {
          await supabase.from('stock_logs').insert({
            product_id: (created as Product).id,
            type: 'in',
            qty: payload.stock,
            note: 'Stok awal produk baru',
          });
        }
        setFeedback({ type: 'success', text: `Produk "${payload.name}" berhasil ditambahkan.` });
      }

      setForm(EMPTY_FORM);
      setShowForm(false);
      await onProductsChanged();
    } catch (err) {
      const errObj = err as { code?: string; message?: string };
      const message = errObj?.message || String(err);
      const isDuplicate =
        errObj?.code === '23505' || message.toLowerCase().includes('duplicate key');
      setFeedback({
        type: 'error',
        text: isDuplicate
          ? `Barcode "${payload.barcode}" sudah terdaftar pada produk lain.`
          : `Gagal menyimpan produk: ${message}`,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: Product) {
    if (!supabase) return;
    setConfirmDeleteId(null);
    const { error } = await supabase.from('products').delete().eq('id', product.id);
    if (error) {
      setFeedback({ type: 'error', text: `Gagal menghapus: ${error.message}` });
      return;
    }
    setFeedback({ type: 'success', text: `Produk "${product.name}" dihapus.` });
    await onProductsChanged();
  }

  function startEdit(product: Product) {
    setForm({
      id: product.id,
      barcode: product.barcode,
      name: product.name,
      category: product.category || 'Umum',
      buy_price: String(product.buy_price),
      sell_price: String(product.sell_price),
      stock: String(product.stock),
      min_stock: String(product.min_stock),
      variants_text: (product.variants || [])
        .map((v) => (v.price_delta ? `${v.name}:${v.price_delta}` : v.name))
        .join(', '),
      units_text: (product.units || [])
        .map((u) => `${u.name}=${u.multiplier}:${u.price}`)
        .join(', '),
      wholesale_text: (product.wholesale_tiers || [])
        .map((t) => `${t.min_qty}:${t.unit_price}`)
        .join(', '),
      expiry_date: product.expiry_date || '',
    });
    setShowForm(true);
  }

  return (
    <div className="inventory-layout">
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      {/* Panel Scan Kurangi / Tambah Stok */}
      <section className="card">
        <div className="section-header">
          <div>
            <h2>Scan Mutasi Stok (Masuk / Kurangi Stok)</h2>
            <p className="muted-text">
              Gunakan barcode scanner untuk mengurangi stok (rusak, kedaluwarsa, pakai toko) atau menambah stok masuk.
            </p>
          </div>
          <div className="mode-toggle">
            <button
              type="button"
              className={`chip ${stockMode === 'out' ? 'active-danger' : ''}`}
              onClick={() => {
                setStockMode('out');
                setAdjustNote('Rusak / Kadaluarsa');
              }}
            >
              <ArrowDownCircle size={16} /> Kurangi Stok
            </button>
            <button
              type="button"
              className={`chip ${stockMode === 'in' ? 'active' : ''}`}
              onClick={() => {
                setStockMode('in');
                setAdjustNote('Restock Supplier');
              }}
            >
              <ArrowUpCircle size={16} /> Tambah Stok
            </button>
          </div>
        </div>

        <BarcodeScanner
          onScan={handleScanForStock}
          placeholder="Scan barcode barang yang stoknya ingin diubah..."
          autoFocus={false}
          buttonLabel="Pilih Barang"
        />

        {notFoundBarcode && (
          <div style={{ marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setForm({ ...EMPTY_FORM, barcode: notFoundBarcode });
                setShowForm(true);
                setNotFoundBarcode('');
                setFeedback(null);
              }}
            >
              <Plus size={15} /> Daftarkan &ldquo;{notFoundBarcode}&rdquo; sebagai Produk Baru
            </button>
          </div>
        )}

        {scannedProduct && (
          <form onSubmit={handleStockAdjustment} className="stock-adjust-card">
            <div>
              <strong>{scannedProduct.name}</strong>
              <p className="muted-text">
                Barcode: {scannedProduct.barcode} • Stok Saat Ini:{' '}
                <b>{scannedProduct.stock} pcs</b>
              </p>
            </div>
            <div className="stock-adjust-fields">
              <label>
                Jumlah ({stockMode === 'out' ? 'Dikurangi' : 'Ditambah'})
                <input
                  type="number"
                  min="1"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="input"
                  required
                />
              </label>
              <label style={{ flex: 2 }}>
                Catatan / Alasan
                <input
                  type="text"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="Misal: Rusak, Expired, Restock..."
                  className="input"
                />
              </label>
              <button
                type="submit"
                disabled={adjusting}
                className={`btn ${stockMode === 'out' ? 'btn-danger' : 'btn-primary'}`}
              >
                {adjusting
                  ? 'Menyimpan...'
                  : stockMode === 'out'
                  ? 'Kurangi Stok'
                  : 'Tambah Stok'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Daftar & Form Produk */}
      <section className="card">
        <div className="section-header">
          <h2>Daftar Produk ({products.length})</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {canBulkImport && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowImportModal(true)}
              >
                <FileSpreadsheet size={16} />
                <span>Import CSV</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setForm(EMPTY_FORM);
                setShowForm((prev) => !prev);
              }}
            >
              <Plus size={16} />
              <span>{showForm ? 'Tutup Form' : 'Tambah Produk'}</span>
            </button>
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSaveProduct} className="product-form">
            <div className="form-grid">
              <label style={{ gridColumn: '1 / -1' }}>
                Barcode * (Scan Kamera / Scanner USB / Ketik Manual)
                <BarcodeScanner
                  value={form.barcode}
                  onChange={(val) => setForm((prev) => ({ ...prev, barcode: val }))}
                  onScan={(val) => setForm((prev) => ({ ...prev, barcode: val }))}
                  placeholder="Scan pakai kamera, scanner USB, atau ketik manual"
                  autoFocus={false}
                  hideSubmit
                  required
                  closeCameraOnScan
                />
              </label>
              <label>
                Nama Produk *
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Kopi Susu 250ml"
                  className="input"
                  required
                />
              </label>
              <label>
                Kategori
                <input
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Minuman / Snack / dll"
                  className="input"
                />
              </label>
              <label>
                Harga Modal (HPP)
                <input
                  type="number"
                  min="0"
                  value={form.buy_price}
                  onChange={(e) => setForm({ ...form, buy_price: e.target.value })}
                  placeholder="0"
                  className="input"
                  required
                />
              </label>
              <label>
                Harga Jual *
                <input
                  type="number"
                  min="0"
                  value={form.sell_price}
                  onChange={(e) => setForm({ ...form, sell_price: e.target.value })}
                  placeholder="0"
                  className="input"
                  required
                />
              </label>

              {/* Sprint 13 Epik 10: ALPHOS PriceShield Margin Alert & Rupiah Rounding */}
              {canPriceShield && priceShield.isEroded && (
                <div
                  style={{
                    gridColumn: '1 / -1',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--warning-border)',
                    background: 'var(--warning-bg)',
                    color: 'var(--warning-text)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    fontSize: '0.84rem',
                  }}
                  role="alert"
                >
                  <div>
                    <strong>ALPHOS PriceShield: Margin tergerus ({priceShield.currentMarginPercent.toFixed(1)}%)</strong>
                    <div>
                      Saran harga jual siap kembalian ({shieldRoundingStep === 1000 ? 'per Rp 1.000' : 'per Rp 500'}):{' '}
                      <strong>{formatRupiah(priceShield.suggestedPrice)}</strong> (margin baru{' '}
                      {priceShield.newMarginPercent.toFixed(1)}%)
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      aria-label="Pembulatan Rupiah PriceShield"
                      className="input"
                      style={{ width: 'auto', padding: '4px 8px', fontSize: '0.8rem' }}
                      value={shieldRoundingStep}
                      onChange={(e) => setShieldRoundingStep(Number(e.target.value) === 1000 ? 1000 : 500)}
                    >
                      <option value={500}>Bulatkan Rp 500</option>
                      <option value={1000}>Bulatkan Rp 1.000</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, sell_price: String(priceShield.suggestedPrice) }))
                      }
                    >
                      Terapkan Harga Baru
                    </button>
                  </div>
                </div>
              )}
              <label>
                Stok Awal
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  placeholder="0"
                  className="input"
                  required
                />
              </label>
              <label>
                Batas Peringatan Stok
                <input
                  type="number"
                  min="0"
                  value={form.min_stock}
                  onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
                  className="input"
                />
              </label>
              <label>
                Varian Produk {canUseVariants ? '(Opsional)' : '(Gen Beta)'}
                <input
                  type="text"
                  value={form.variants_text}
                  onChange={(e) => setForm({ ...form, variants_text: e.target.value })}
                  placeholder="Contoh: Original:0, Pedas:2000"
                  className="input"
                  disabled={!canUseVariants}
                />
              </label>
              <label>
                Multi-Satuan {canUseWholesale ? '(Opsional)' : '(Gen Gamma)'}
                <input
                  type="text"
                  value={form.units_text}
                  onChange={(e) => setForm({ ...form, units_text: e.target.value })}
                  placeholder="Contoh: Pak=10:45000, Dus=24:100000"
                  className="input"
                  disabled={!canUseWholesale}
                />
              </label>
              <label>
                Harga Grosir Bertingkat {canUseWholesale ? '(Opsional)' : '(Gen Gamma)'}
                <input
                  type="text"
                  value={form.wholesale_text}
                  onChange={(e) => setForm({ ...form, wholesale_text: e.target.value })}
                  placeholder="Contoh: 5:14000, 10:13000"
                  className="input"
                  disabled={!canUseWholesale}
                />
              </label>
              <label>
                Tanggal Kadaluarsa {canUseExpiry ? '(Opsional)' : '(Gen Beta)'}
                <input
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                  className="input"
                  disabled={!canUseExpiry}
                />
              </label>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setShowForm(false);
                  setForm(EMPTY_FORM);
                }}
              >
                Batal
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Menyimpan...' : form.id ? 'Update Produk' : 'Simpan Produk'}
              </button>
            </div>
          </form>
        )}

        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk berdasarkan nama, barcode, atau kategori..."
            className="input"
          />
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Barcode</th>
                <th>Nama Produk</th>
                <th>Kategori</th>
                <th>Modal</th>
                <th>Harga Jual</th>
                <th>Stok</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center muted-text">
                    Belum ada produk. Klik &quot;Tambah Produk&quot; untuk mulai mengisi data.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => (
                  <tr key={p.id}>
                    <td><code>{p.barcode}</code></td>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.category || 'Umum'}</td>
                    <td>{formatRupiah(p.buy_price)}</td>
                    <td><strong>{formatRupiah(p.sell_price)}</strong></td>
                    <td>
                      <span className={`stock-pill ${p.stock <= p.min_stock ? 'low' : ''}`}>
                        {p.stock}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        {canPrintBarcode && (
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => setLabelProduct(p)}
                            title="Cetak Stiker Barcode & Label Rak"
                          >
                            <Barcode size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => startEdit(p)}
                          title="Edit Produk"
                        >
                          <Edit2 size={14} />
                        </button>
                        {confirmDeleteId === p.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(p)}
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => setConfirmDeleteId(p.id)}
                            title="Hapus Produk"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <SupplierPurchaseManager
        products={products}
        onRefreshProducts={onProductsChanged}
      />

      <PromoBundleManager />

      <StockOpnamePanel
        products={products}
        onProductsChanged={onProductsChanged}
      />

      <BranchTransferPanel
        products={products}
        onProductsChanged={onProductsChanged}
      />

      {showImportModal && (
        <BulkProductImportModal
          onClose={() => setShowImportModal(false)}
          onImported={onProductsChanged}
        />
      )}

      {labelProduct && (
        <BarcodeLabelModal product={labelProduct} onClose={() => setLabelProduct(null)} />
      )}
    </div>
  );
}
