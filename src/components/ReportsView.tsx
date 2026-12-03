'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Receipt, RefreshCw, RotateCcw } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { useStoreSettings } from '../contexts/useStoreSettings';
import { useThemeLang } from '../contexts/useThemeLang';
import { supabase } from '../lib/supabaseClient';
import {
  isAdminRole,
  type FeedbackMessage,
  type Product,
  type ReceiptModalData,
  type StockLog,
  type Transaction,
  type TransactionItem,
} from '../types/pos';
import { buildCsvString } from '../utils/csv';
import { formatDateTime, formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';
import { recordAuditLog } from '../utils/auditLog';
import AuditLogPanel from './AuditLogPanel';
import CustomerLoyaltyPanel from './CustomerLoyaltyPanel';
import FinancialReportSheet from './FinancialReportSheet';
import OpexProfitPanel from './OpexProfitPanel';
import ReturnModal from './ReturnModal';
import StaffTrustPanel from './StaffTrustPanel';
import StockIQPanel from './StockIQPanel';

interface TodayTransactionSummary {
  total_amount: number;
  transaction_items?: Array<Pick<TransactionItem, 'product_id' | 'price' | 'cost_price' | 'qty'>>;
}

function getStartOfTodayIso(): string {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return start.toISOString();
}

async function queryReportsData({
  isOwner,
  userId,
  shiftFilterId,
  startDate,
  endDate,
}: {
  isOwner: boolean;
  userId?: string;
  shiftFilterId: string | null;
  startDate: string;
  endDate: string;
}): Promise<{
  transactions: Transaction[];
  todayTransactions: TodayTransactionSummary[];
  stockLogs: StockLog[];
}> {
  if (!supabase) {
    return { transactions: [], todayTransactions: [], stockLogs: [] };
  }

  const startOfTodayIso = getStartOfTodayIso();
  const hasDateRange = Boolean(startDate || endDate);
  const startIso = startDate ? new Date(`${startDate}T00:00:00`).toISOString() : null;
  const endIso = endDate ? new Date(`${endDate}T23:59:59.999`).toISOString() : null;

  let txQuery = supabase
    .from('transactions')
    .select('*, transaction_items(*), cashier:profiles(full_name)')
    .order('created_at', { ascending: false })
    .limit(hasDateRange ? 500 : 50);

  if (startIso) txQuery = txQuery.gte('created_at', startIso);
  if (endIso) txQuery = txQuery.lte('created_at', endIso);

  let todayQuery = supabase
    .from('transactions')
    .select('total_amount, transaction_items(product_id, price, cost_price, qty)')
    .gte('created_at', startOfTodayIso);

  if (!isOwner && userId) {
    txQuery = txQuery.eq('cashier_id', userId);
    todayQuery = todayQuery.eq('cashier_id', userId);
    if (shiftFilterId) {
      txQuery = txQuery.eq('shift_id', shiftFilterId);
      todayQuery = todayQuery.eq('shift_id', shiftFilterId);
    }
  }

  let stockLogsQuery = isOwner
    ? supabase
        .from('stock_logs')
        .select('*, products(name, barcode)')
        .order('created_at', { ascending: false })
        .limit(hasDateRange ? 500 : 50)
    : null;

  if (stockLogsQuery && startIso) stockLogsQuery = stockLogsQuery.gte('created_at', startIso);
  if (stockLogsQuery && endIso) stockLogsQuery = stockLogsQuery.lte('created_at', endIso);

  const [txResult, todayResult, stockLogsResult] = await Promise.all([
    txQuery,
    todayQuery,
    stockLogsQuery ?? Promise.resolve({ data: [] as StockLog[] }),
  ]);

  return {
    transactions: (txResult.data as Transaction[]) || [],
    todayTransactions: (todayResult.data as TodayTransactionSummary[]) || [],
    stockLogs: isOwner ? ((stockLogsResult.data as StockLog[]) || []) : [],
  };
}

function downloadCsvFile(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface ReportsViewProps {
  products: Product[];
  onOpenReceipt: (data: ReceiptModalData) => void;
}

export default function ReportsView({ products, onOpenReceipt }: ReportsViewProps) {
  const { user, profile, activeShift } = useAuth();
  const { settings } = useStoreSettings();
  const { lang } = useThemeLang();
  const isOwner = isAdminRole(profile?.role);
  const canReturnTx = canUseFeature(profile, 'pin_return_void');
  const [returnTarget, setReturnTarget] = useState<Transaction | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [todayTransactions, setTodayTransactions] = useState<TodayTransactionSummary[]>([]);
  const [stockLogs, setStockLogs] = useState<StockLog[]>([]);
  const [subTab, setSubTab] = useState<'transactions' | 'stock_logs'>('transactions');
  const [onlyActiveShift, setOnlyActiveShift] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  const shiftFilterId = !isOwner && onlyActiveShift && activeShift ? activeShift.id : null;

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    const result = await queryReportsData({
      isOwner,
      userId: user?.id,
      shiftFilterId,
      startDate,
      endDate,
    });
    setTransactions(result.transactions);
    setTodayTransactions(result.todayTransactions);
    setStockLogs(result.stockLogs);
    setLoading(false);
  }, [isOwner, user?.id, shiftFilterId, startDate, endDate]);

  useEffect(() => {
    let cancelled = false;
    queryReportsData({
      isOwner,
      userId: user?.id,
      shiftFilterId,
      startDate,
      endDate,
    }).then((result) => {
      if (cancelled) return;
      setTransactions(result.transactions);
      setTodayTransactions(result.todayTransactions);
      setStockLogs(result.stockLogs);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isOwner, user?.id, shiftFilterId, startDate, endDate]);

  const summary = useMemo(() => {
    const todayRevenue = todayTransactions.reduce(
      (s, t) => s + Number(t.total_amount),
      0
    );

    const buyPriceMap = new Map(products.map((p) => [p.id, Number(p.buy_price) || 0]));
    let todayProfit = 0;
    for (const tx of todayTransactions) {
      for (const item of tx.transaction_items || []) {
        const snapshotCost = Number(item.cost_price) || 0;
        const unitCost =
          snapshotCost > 0
            ? snapshotCost
            : (item.product_id ? buyPriceMap.get(item.product_id) : undefined) ?? 0;
        todayProfit += (Number(item.price) - unitCost) * item.qty;
      }
    }

    const lowStockCount = products.filter((p) => p.stock <= p.min_stock).length;

    return {
      todayRevenue,
      todayCount: todayTransactions.length,
      todayProfit,
      lowStockCount,
    };
  }, [todayTransactions, products]);

  const activeSubTab = isOwner ? subTab : 'transactions';

  function handleExportCsv() {
    const todayStamp = new Date().toISOString().slice(0, 10);
    if (activeSubTab === 'transactions') {
      const headers = [
        'No. Invoice',
        'Waktu',
        'Kasir',
        'Metode',
        'Subtotal',
        'Diskon',
        'Pajak',
        'Total',
        'Uang Diterima',
        'Kembalian',
      ];
      const rows = transactions.map((tx) => [
        tx.invoice_number,
        formatDateTime(tx.created_at),
        tx.cashier?.full_name || profile?.full_name || 'Kasir',
        tx.payment_method.toUpperCase(),
        tx.subtotal_amount ?? tx.total_amount,
        tx.discount_amount ?? 0,
        tx.tax_amount ?? 0,
        tx.total_amount,
        tx.cash_received,
        tx.change_amount,
      ]);
      downloadCsvFile(`laporan-penjualan-${todayStamp}.csv`, buildCsvString(headers, rows));
      return;
    }

    const headers = ['Waktu', 'Produk', 'Barcode', 'Tipe', 'Perubahan', 'Catatan'];
    const rows = stockLogs.map((log) => [
      formatDateTime(log.created_at),
      log.products?.name || '-',
      log.products?.barcode || '-',
      log.type,
      log.qty,
      log.note || '-',
    ]);
    downloadCsvFile(`laporan-mutasi-stok-${todayStamp}.csv`, buildCsvString(headers, rows));
  }

  return (
    <div className="reports-layout">
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}
      <div className="stats-grid">
        <div className="stat-card">
          <span>{isOwner ? 'Omzet Hari Ini' : 'Omzet Saya Hari Ini'}</span>
          <strong>{formatRupiah(summary.todayRevenue)}</strong>
        </div>
        <div className="stat-card">
          <span>{isOwner ? 'Transaksi Hari Ini' : 'Transaksi Saya Hari Ini'}</span>
          <strong>{summary.todayCount} nota</strong>
        </div>
        {isOwner && (
          <>
            <div className="stat-card">
              <span>Estimasi Laba Kotor</span>
              <strong>{formatRupiah(summary.todayProfit)}</strong>
            </div>
            <div className="stat-card">
              <span>Stok Menipis</span>
              <strong>{summary.lowStockCount} produk</strong>
            </div>
          </>
        )}
      </div>

      <section className="card">
        <div className="section-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className="mode-toggle">
            <button
              type="button"
              className={`chip ${activeSubTab === 'transactions' ? 'active' : ''}`}
              onClick={() => setSubTab('transactions')}
            >
              {isOwner ? 'Riwayat Transaksi' : 'Riwayat Transaksi Saya'}
            </button>
            {isOwner && (
              <button
                type="button"
                className={`chip ${activeSubTab === 'stock_logs' ? 'active' : ''}`}
                onClick={() => setSubTab('stock_logs')}
              >
                Riwayat Mutasi Stok
              </button>
            )}
            {!isOwner && activeShift && (
              <button
                type="button"
                className={`chip ${onlyActiveShift ? 'active' : ''}`}
                onClick={() => setOnlyActiveShift((prev) => !prev)}
              >
                {onlyActiveShift ? 'Filter: Shift Aktif' : 'Filter: Semua Shift Saya'}
              </button>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {isOwner && (
              <>
                <input
                  type="date"
                  className="input"
                  aria-label="Tanggal Mulai"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{ width: 'auto' }}
                />
                <span className="muted-text">-</span>
                <input
                  type="date"
                  className="input"
                  aria-label="Tanggal Akhir"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  style={{ width: 'auto' }}
                />
                {(startDate || endDate) && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setStartDate('');
                      setEndDate('');
                    }}
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleExportCsv}
                  disabled={
                    loading ||
                    (activeSubTab === 'transactions'
                      ? transactions.length === 0
                      : stockLogs.length === 0)
                  }
                >
                  <Download size={15} />{' '}
                  {activeSubTab === 'transactions'
                    ? 'Export Penjualan (CSV)'
                    : 'Export Mutasi Stok (CSV)'}
                </button>
              </>
            )}
            <button type="button" className="btn btn-outline" onClick={handleRefresh}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <p className="muted-text">Memuat laporan...</p>
        ) : activeSubTab === 'transactions' ? (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No. Invoice</th>
                  <th>Waktu</th>
                  {isOwner && <th>Kasir</th>}
                  <th>Metode</th>
                  <th>Total</th>
                  <th>Digital Receipt</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={isOwner ? 6 : 5} className="text-center muted-text">
                      Belum ada transaksi tercatat.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>
                        <code>{tx.invoice_number}</code>
                      </td>
                      <td>{formatDateTime(tx.created_at, lang)}</td>
                      {isOwner && <td>{tx.cashier?.full_name || 'Kasir'}</td>}
                      <td>
                        <span className="badge">{tx.payment_method.toUpperCase()}</span>
                      </td>
                      <td>
                        <strong>{formatRupiah(tx.total_amount)}</strong>
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              onOpenReceipt({
                                transaction: {
                                  ...tx,
                                  cashier_name:
                                    tx.cashier?.full_name || profile?.full_name || 'Kasir',
                                },
                                items: tx.transaction_items || [],
                              })
                            }
                          >
                            <Receipt size={14} /> Lihat Struk
                          </button>
                          {isOwner && canReturnTx && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setReturnTarget(tx)}
                              title="Retur / Void Transaksi (PIN Owner)"
                            >
                              <RotateCcw size={14} /> Retur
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
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Produk</th>
                  <th>Tipe</th>
                  <th>Perubahan</th>
                  <th>Catatan</th>
                </tr>
              </thead>
              <tbody>
                {stockLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center muted-text">
                      Belum ada riwayat perubahan stok.
                    </td>
                  </tr>
                ) : (
                  stockLogs.map((log) => (
                    <tr key={log.id}>
                      <td>{formatDateTime(log.created_at, lang)}</td>
                      <td>
                        <strong>{log.products?.name || '-'}</strong>{' '}
                        <span className="muted-text">({log.products?.barcode || '-'})</span>
                      </td>
                      <td>
                        <span className="badge">{log.type}</span>
                      </td>
                      <td>
                        <strong className={log.qty < 0 ? 'text-danger' : 'text-success'}>
                          {log.qty > 0 ? `+${log.qty}` : log.qty}
                        </strong>
                      </td>
                      <td>{log.note || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isOwner && (
        <>
          <OpexProfitPanel
            grossRevenue={summary.todayRevenue}
            estimatedCogs={Math.max(0, summary.todayRevenue - summary.todayProfit)}
            transactionCount={summary.todayCount}
            storeName={settings.store_name}
          />
          <FinancialReportSheet
            storeName={settings.store_name}
            transactions={transactions}
            grossRevenue={summary.todayRevenue}
            grossProfit={summary.todayProfit}
          />
          <StockIQPanel products={products} />
          <StaffTrustPanel transactions={transactions} />
          <CustomerLoyaltyPanel />
          <AuditLogPanel />
        </>
      )}

      {returnTarget && (
        <ReturnModal
          transaction={returnTarget}
          items={returnTarget.transaction_items || []}
          expectedPin={settings.owner_pin || '123456'}
          authorizedByName={profile?.full_name || 'Owner'}
          onClose={() => setReturnTarget(null)}
          onCompleted={(inv) => {
            void recordAuditLog(supabase, {
              actorName: profile?.full_name || profile?.username || 'Owner',
              actorRole: profile?.role || 'owner',
              action: 'RETURN_VOID_TX',
              entity: 'transaction_returns',
              details: `Retur transaksi ${inv} disetujui via PIN Owner`,
            });
            setFeedback({
              type: 'success',
              text: `Retur untuk ${inv} berhasil dicatat dan stok produk telah dipulihkan.`,
            });
            handleRefresh();
          }}
        />
      )}
    </div>
  );
}
