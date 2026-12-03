'use client';

import { FileText, Lock, Printer } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import type { Transaction } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';

export interface FinancialReportSheetProps {
  storeName: string;
  transactions: Transaction[];
  grossRevenue: number;
  grossProfit: number;
}

export default function FinancialReportSheet({
  storeName,
  transactions,
  grossRevenue,
  grossProfit,
}: FinancialReportSheetProps) {
  const { profile } = useAuth();
  const allowed = canUseFeature(profile, 'financial_pdf_report');

  if (!allowed) {
    return (
      <section className="card">
        <div className="section-header">
          <h2>
            <FileText size={18} /> Laporan Keuangan & Pajak Siap Cetak (PDF)
          </h2>
          <span className="pill-badge">
            <Lock size={12} /> Eksklusif Gen Gamma
          </span>
        </div>
        <p className="muted-text">
          Cetak atau simpan PDF rekap pembukuan resmi (Omzet, HPP, Laba Kotor, PPN, dan Rekap per Metode Pembayaran) pada paket Gen Gamma.
        </p>
      </section>
    );
  }

  const totals = transactions.reduce(
    (acc, tx) => {
      const amt = Number(tx.total_amount) || 0;
      const tax = Number(tx.tax_amount) || 0;
      const method = (tx.payment_method || 'cash').toLowerCase();
      acc.tax += tax;
      if (method === 'qris') acc.qris += amt;
      else if (method === 'transfer') acc.transfer += amt;
      else acc.cash += amt;
      return acc;
    },
    { cash: 0, qris: 0, transfer: 0, tax: 0 }
  );

  const estimatedCogs = Math.max(0, grossRevenue - grossProfit);

  return (
    <section className="card">
      <div className="section-header">
        <h2>
          <FileText size={18} /> Laporan Keuangan & Pajak Siap Cetak (PDF)
        </h2>
        <button type="button" className="btn btn-primary btn-sm no-print" onClick={() => window.print()}>
          <Printer size={14} /> Cetak / Simpan PDF
        </button>
      </div>

      <p className="muted-text" style={{ marginTop: 0, fontSize: '0.84rem' }}>
        Ringkasan pembukuan resmi <strong>{storeName}</strong> ({transactions.length} transaksi lunas tercatat).
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Pos Keuangan</th>
              <th>Nominal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Total Omzet Penjualan Lunas</td>
              <td><strong>{formatRupiah(grossRevenue)}</strong></td>
            </tr>
            <tr>
              <td>Estimasi HPP (Modal Pokok Terjual)</td>
              <td>{formatRupiah(estimatedCogs)}</td>
            </tr>
            <tr>
              <td>Laba Kotor (Gross Profit)</td>
              <td><strong className="text-success">{formatRupiah(grossProfit)}</strong></td>
            </tr>
            <tr>
              <td>Total Pajak PPN Terkumpul</td>
              <td>{formatRupiah(totals.tax)}</td>
            </tr>
            <tr>
              <td>Rekap Pembayaran: Tunai (Cash)</td>
              <td>{formatRupiah(totals.cash)}</td>
            </tr>
            <tr>
              <td>Rekap Pembayaran: QRIS</td>
              <td>{formatRupiah(totals.qris)}</td>
            </tr>
            <tr>
              <td>Rekap Pembayaran: Transfer Bank</td>
              <td>{formatRupiah(totals.transfer)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
