'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useThemeLang } from '../contexts/useThemeLang';
import type {
  PublicReceipt,
  ReceiptTheme,
  StoreSettings,
  Transaction,
  TransactionItem,
} from '../types/pos';
import { STORE_INFO, formatDateTime, formatRupiah } from '../utils/format';
import AlphosLogo from './AlphosLogo';

export type ReceiptStoreInfo = Partial<StoreSettings> & {
  name?: string;
  footerNote?: string;
};

export interface ReceiptContentProps {
  transaction: Transaction | PublicReceipt;
  items: TransactionItem[];
  storeInfo?: ReceiptStoreInfo | null;
  isFreePlan?: boolean;
  isDigital?: boolean;
  isCashierCopy?: boolean;
  themeOverride?: ReceiptTheme;
}

function formatPaymentLabel(raw: string | undefined, lang: 'id' | 'en'): string {
  const val = (raw || 'cash').toLowerCase();
  if (val === 'cash') return lang === 'en' ? 'Cash' : 'Tunai';
  if (val === 'qris') return 'QRIS';
  if (val === 'transfer') return lang === 'en' ? 'Bank Transfer' : 'Transfer Bank';
  if (val.includes('split')) return 'Split Pay';
  return val.toUpperCase();
}

export default function ReceiptContent({
  transaction,
  items,
  storeInfo,
  isFreePlan = false,
  isDigital = false,
  isCashierCopy = false,
  themeOverride,
}: ReceiptContentProps) {
  const { dict, lang } = useThemeLang();
  const r = dict.receipt;

  const receiptStore = 'store_settings' in transaction ? transaction.store_settings : undefined;
  const resolvedStore: ReceiptStoreInfo | null | undefined = storeInfo ?? receiptStore;
  const storeName =
    resolvedStore?.store_name?.trim() || resolvedStore?.name?.trim() || STORE_INFO.name;
  const storeAddress = resolvedStore?.address?.trim() || STORE_INFO.address;
  const rawPhone = resolvedStore?.phone?.trim() || '';
  const storePhone = rawPhone && rawPhone !== '-' ? rawPhone : '';
  const storeFooter =
    resolvedStore?.footer_note?.trim() || resolvedStore?.footerNote?.trim() || STORE_INFO.footerNote;
  const customLogoUrl = !isFreePlan ? resolvedStore?.receipt_logo_url?.trim() || null : null;

  const activeTheme: ReceiptTheme =
    themeOverride ||
    (isFreePlan ? 'thermal_classic' : resolvedStore?.receipt_theme || 'thermal_classic');

  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (isDigital || isCashierCopy) return;
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/receipt/${encodeURIComponent(transaction.invoice_number)}`;
    let cancelled = false;
    void QRCode.toDataURL(url, {
      margin: 1,
      width: activeTheme === 'eco_slim' ? 140 : 180,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#ffffff' },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [activeTheme, isCashierCopy, isDigital, transaction.invoice_number]);

  const subtotalAmount = Number(transaction.subtotal_amount ?? 0);
  const discountAmount = Number(transaction.discount_amount ?? 0);
  const taxAmount = Number(transaction.tax_amount ?? 0);
  const taxRate = Number(transaction.tax_rate ?? 0);
  const totalAmount = Number(transaction.total_amount ?? 0);
  const totalItemDiscount = items.reduce((sum, i) => sum + Number(i.discount_amount ?? 0), 0);
  const totalSaved = discountAmount + totalItemDiscount;
  const totalPcs = items.reduce((sum, i) => sum + (Number(i.qty) || 0), 0);
  const paymentLabel = formatPaymentLabel(transaction.payment_method, lang);
  const showBreakdown =
    discountAmount > 0 ||
    taxAmount > 0 ||
    (subtotalAmount > 0 && subtotalAmount !== totalAmount);

  // =========================================================================
  // MODE A: SALINAN KASIR / MERCHANT COPY (SUPER COMPACT ARCHIVE SLIP)
  // =========================================================================
  if (isCashierCopy) {
    return (
      <div className="receipt-paper receipt-cashier-copy">
        <div className="receipt-copy-banner">*** SALINAN KASIR ***</div>
        <div className="receipt-meta">
          <div>
            <span>{transaction.invoice_number}</span>
            <span>{formatDateTime(transaction.created_at, lang)}</span>
          </div>
          {transaction.cashier_name && (
            <div>
              <span>{r.cashier}</span>
              <span>{transaction.cashier_name}</span>
            </div>
          )}
        </div>
        <div className="receipt-divider" />
        <div className="receipt-items">
          {items.map((item, idx) => (
            <div key={item.id || idx} className="receipt-eco-row">
              <span>
                {item.qty}x {item.product_name}
              </span>
              <span>{formatRupiah(item.subtotal)}</span>
            </div>
          ))}
        </div>
        <div className="receipt-divider" />
        <div className="receipt-totals">
          <div className="receipt-total-main">
            <span>TOTAL ({totalPcs} PCS)</span>
            <span>{formatRupiah(totalAmount)}</span>
          </div>
          <div>
            <span>LUNAS ({paymentLabel})</span>
            <span>
              {r.change}: {formatRupiah(transaction.change_amount)}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODE B: DIGITAL E-RECEIPT (/receipt/[invoice] - KONSEP 4, NO QR/BARCODE)
  // =========================================================================
  if (isDigital) {
    return (
      <div className="receipt-paper receipt-digital-card" id="printable-receipt">
        <div className="receipt-digital-banner">
          <div>
            <div className="receipt-digital-title">BUKTI PEMBAYARAN LUNAS</div>
            <div className="receipt-digital-sub">ALPHOS Verified E-Receipt</div>
          </div>
          <div className="receipt-digital-time">{formatDateTime(transaction.created_at, lang)}</div>
        </div>

        <div className="receipt-digital-body">
          <div className="receipt-digital-hero">
            <span className="receipt-digital-label">Total Pembayaran Sah</span>
            <strong className="receipt-digital-amount">{formatRupiah(totalAmount)}</strong>
            <span className="receipt-digital-method">
              {paymentLabel} (Dibayar {formatRupiah(transaction.cash_received)} | {r.change}{' '}
              {formatRupiah(transaction.change_amount)})
            </span>
          </div>

          <div className="receipt-meta">
            <div>
              <span>Merchant</span>
              <strong>{storeName}</strong>
            </div>
            <div>
              <span>No. Referensi</span>
              <span>{transaction.invoice_number}</span>
            </div>
            {transaction.cashier_name && (
              <div>
                <span>{r.cashier}</span>
                <span>{transaction.cashier_name}</span>
              </div>
            )}
            <div>
              <span>Total Barang</span>
              <span>
                {items.length} Jenis ({totalPcs} Pcs)
              </span>
            </div>
          </div>

          <div className="receipt-divider" />

          <div className="receipt-items">
            {items.map((item, idx) => {
              const itemDiscount = Number(item.discount_amount ?? 0);
              return (
                <div key={item.id || idx} className="receipt-item-block">
                  <div className="receipt-item-name">{item.product_name}</div>
                  <div className="receipt-item-calc">
                    <span>
                      {item.qty} x {formatRupiah(item.price)}
                      {itemDiscount > 0 ? ` (-${formatRupiah(itemDiscount)})` : ''}
                    </span>
                    <span className="receipt-item-sub">{formatRupiah(item.subtotal)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {showBreakdown && (
            <>
              <div className="receipt-divider" />
              <div className="receipt-totals">
                <div>
                  <span>{r.subtotal}</span>
                  <span>{formatRupiah(subtotalAmount || totalAmount)}</span>
                </div>
                {discountAmount > 0 && (
                  <div>
                    <span>{r.discount}</span>
                    <span>-{formatRupiah(discountAmount)}</span>
                  </div>
                )}
                {taxAmount > 0 && (
                  <div>
                    <span>
                      {r.tax}
                      {taxRate > 0 ? ` (${taxRate}%)` : ''}
                    </span>
                    <span>{formatRupiah(taxAmount)}</span>
                  </div>
                )}
              </div>
            </>
          )}

          <div className="receipt-divider" />
          <div className="receipt-footer">
            <p className="receipt-verified-note">Transaksi Lunas Terverifikasi</p>
            <p>{storeFooter}</p>
            {isFreePlan && <p className="receipt-watermark">Powered by ALPHOS Smart POS</p>}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODE C: PHYSICAL THERMAL RECEIPTS (3 THEMES + REAL CENTERED ISO QR CODE)
  // =========================================================================
  const qrSize = activeTheme === 'eco_slim' ? 76 : 96;

  return (
    <div
      className={`receipt-paper receipt-theme-${activeTheme}`}
      id="printable-receipt"
    >
      {activeTheme === 'eco_slim' ? (
        <div className="receipt-header">
          <h3>
            {storeName}
            {storePhone ? ` | ${storePhone}` : ''}
          </h3>
          <p className="receipt-eco-meta">
            {transaction.invoice_number} | {formatDateTime(transaction.created_at, lang)}
            {transaction.cashier_name ? ` | ${transaction.cashier_name}` : ''}
          </p>
        </div>
      ) : (
        <div className="receipt-header">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.35rem' }}>
            {customLogoUrl ? (
              <img
                src={customLogoUrl}
                alt={storeName}
                className="receipt-custom-logo"
                width={150}
                height={44}
              />
            ) : (
              <AlphosLogo variant="thermal" width={150} height={32} />
            )}
          </div>
          <h3>{storeName}</h3>
          <p>{storeAddress}</p>
          {storePhone && (
            <p>
              {r.phonePrefix}: {storePhone}
            </p>
          )}
        </div>
      )}

      {activeTheme !== 'eco_slim' && (
        <>
          <div className="receipt-divider" />
          <div className="receipt-meta">
            <div>
              <span>{r.invoiceNo}</span>
              <strong>{transaction.invoice_number}</strong>
            </div>
            <div>
              <span>{r.date}</span>
              <span>{formatDateTime(transaction.created_at, lang)}</span>
            </div>
            {transaction.cashier_name && (
              <div>
                <span>{r.cashier}</span>
                <span>{transaction.cashier_name}</span>
              </div>
            )}
            <div>
              <span>{r.payment}</span>
              <span>{paymentLabel}</span>
            </div>
          </div>
        </>
      )}

      <div className="receipt-divider" />

      {activeTheme === 'wholesale_tabular' ? (
        <table className="receipt-table">
          <thead>
            <tr>
              <th>BARANG</th>
              <th className="text-center">QTY</th>
              <th className="text-right">HARGA</th>
              <th className="text-right">JUMLAH</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const itemDiscount = Number(item.discount_amount ?? 0);
              return (
                <tr key={item.id || idx}>
                  <td>
                    <strong>{item.product_name}</strong>
                    {itemDiscount > 0 && (
                      <div className="receipt-disc-note">Disc -{formatRupiah(itemDiscount)}</div>
                    )}
                  </td>
                  <td className="text-center">{item.qty}</td>
                  <td className="text-right">{formatRupiah(item.price)}</td>
                  <td className="text-right">
                    <strong>{formatRupiah(item.subtotal)}</strong>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : activeTheme === 'eco_slim' ? (
        <div className="receipt-items">
          {items.map((item, idx) => (
            <div key={item.id || idx} className="receipt-eco-row">
              <span>
                {item.qty}x {item.product_name}
              </span>
              <strong>{formatRupiah(item.subtotal)}</strong>
            </div>
          ))}
        </div>
      ) : (
        <div className="receipt-items">
          {items.map((item, idx) => {
            const itemDiscount = Number(item.discount_amount ?? 0);
            return (
              <div key={item.id || idx} className="receipt-item-block">
                <div className="receipt-item-name">{item.product_name}</div>
                <div className="receipt-item-calc">
                  <span>
                    {item.qty} x {formatRupiah(item.price)}
                  </span>
                  <span className="receipt-item-sub">{formatRupiah(item.subtotal)}</span>
                </div>
                {itemDiscount > 0 && (
                  <div className="receipt-item-calc receipt-disc-note">
                    <span>{r.itemDiscount}</span>
                    <span>-{formatRupiah(itemDiscount)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="receipt-divider" />

      <div className="receipt-totals">
        <div>
          <span>Total Barang</span>
          <span>
            {items.length} Jenis ({totalPcs} Pcs)
          </span>
        </div>
        {showBreakdown && (
          <div>
            <span>{r.subtotal}</span>
            <span>{formatRupiah(subtotalAmount || totalAmount)}</span>
          </div>
        )}
        {discountAmount > 0 && (
          <div>
            <span>{r.discount}</span>
            <span>-{formatRupiah(discountAmount)}</span>
          </div>
        )}
        {taxAmount > 0 && (
          <div>
            <span>
              {r.tax}
              {taxRate > 0 ? ` (${taxRate}%)` : ''}
            </span>
            <span>{formatRupiah(taxAmount)}</span>
          </div>
        )}
        <div className="receipt-total-main">
          <span>TOTAL BAYAR (LUNAS)</span>
          <span>{formatRupiah(totalAmount)}</span>
        </div>
        <div>
          <span>{r.paid} ({paymentLabel})</span>
          <span>{formatRupiah(transaction.cash_received)}</span>
        </div>
        <div>
          <span>{r.change}</span>
          <strong>{formatRupiah(transaction.change_amount)}</strong>
        </div>
      </div>

      {activeTheme === 'wholesale_tabular' && totalSaved > 0 && (
        <div className="receipt-savings-banner">
          ANDA HEMAT {formatRupiah(totalSaved)} HARI INI!
        </div>
      )}

      <div className="receipt-divider" />

      <div className="receipt-footer">
        {qrDataUrl && (
          <div className="receipt-qr-block">
            <p className="receipt-qr-caption">
              Scan QR di bawah untuk Struk Digital Resmi (E-Receipt):
            </p>
            <img
              src={qrDataUrl}
              alt={`QR E-Receipt ${transaction.invoice_number}`}
              width={qrSize}
              height={qrSize}
              className="receipt-qr-img"
            />
            <span className="receipt-qr-code">{transaction.invoice_number}</span>
          </div>
        )}
        <p>{storeFooter}</p>
        {isFreePlan && <p className="receipt-watermark">Powered by ALPHOS Smart POS</p>}
      </div>
    </div>
  );
}
