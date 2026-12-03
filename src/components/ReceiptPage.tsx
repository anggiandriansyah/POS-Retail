'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Copy, Gift, Printer } from 'lucide-react';
import { useThemeLang } from '../contexts/useThemeLang';
import { supabase } from '../lib/supabaseClient';
import type { PublicReceipt, TransactionItem } from '../types/pos';
import ReceiptContent from './ReceiptContent';
import ThemeLangToggles from './ThemeLangToggles';

export interface ReceiptPageProps {
  invoiceNumber: string;
}

export default function ReceiptPage({ invoiceNumber }: ReceiptPageProps) {
  const { dict } = useThemeLang();
  const [transaction, setTransaction] = useState<PublicReceipt | null>(null);
  const [items, setItems] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedReferral, setCopiedReferral] = useState(false);

  const referralStoreSlug = (transaction?.store_settings?.store_name || 'ALPHOS')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 8)
    .toUpperCase();
  const referralCode = `REF-${referralStoreSlug || 'ALPHOS'}`;

  function handleCopyReferral() {
    const url = `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    setCopiedReferral(true);
    setTimeout(() => setCopiedReferral(false), 2500);
  }

  useEffect(() => {
    async function fetchReceipt() {
      setLoading(true);
      if (!supabase) {
        setError(dict.supabaseNotConfigured);
        setLoading(false);
        return;
      }

      const { data, error: rpcError } = await supabase.rpc('get_public_receipt', {
        p_invoice: invoiceNumber,
      });

      if (rpcError || !data) {
        setError(dict.receiptNotFound);
      } else {
        const receipt = data as PublicReceipt;
        setTransaction(receipt);
        setItems(receipt.items || []);
      }
      setLoading(false);
    }

    fetchReceipt();
  }, [dict.receiptNotFound, dict.supabaseNotConfigured, invoiceNumber]);

  return (
    <div className="receipt-public-page">
      <div className="receipt-public-actions no-print">
        <Link href="/" className="btn btn-outline">
          <ArrowLeft size={16} /> {dict.backToPos}
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <ThemeLangToggles compact />
          {transaction && (
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              <Printer size={16} /> {dict.printSavePdf}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="muted-text">{dict.loadingReceipt}</p>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : transaction ? (
        <>
          <ReceiptContent
            transaction={transaction}
            items={items}
            storeInfo={transaction.store_settings}
            isDigital
          />

          {/* Sprint 13 Epik 8: ALPHOS E-Receipt Referral Card (+30 days active bonus) */}
          <aside
            className="card no-print"
            style={{
              maxWidth: '460px',
              width: '100%',
              margin: '18px auto 0',
              border: '1px solid var(--primary-border)',
              background: 'var(--primary-soft)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '0.92rem' }}>
              <Gift size={16} aria-hidden="true" />
              <span>Punya toko ritel atau usaha dagang sendiri?</span>
            </div>
            <p className="muted-text" style={{ margin: '6px 0 12px', fontSize: '0.82rem', lineHeight: 1.5 }}>
              Coba kasir ALPHOS gratis 30 hari penuh memakai kode rujukan toko ini. Saat Anda berlangganan, toko pengajak otomatis menerima tambahan masa aktif +30 hari.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <Link href={`/?ref=${encodeURIComponent(referralCode)}`} className="btn btn-primary btn-sm">
                Coba ALPHOS 30 Hari Gratis
              </Link>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleCopyReferral}>
                {copiedReferral ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copiedReferral ? 'Tautan disalin' : referralCode}</span>
              </button>
            </div>
          </aside>
        </>
      ) : null}
    </div>
  );
}
