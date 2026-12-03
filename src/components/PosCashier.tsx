'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Minus,
  Monitor,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShoppingCart,
  Split,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { useStoreSettings } from '../contexts/useStoreSettings';
import { useThemeLang } from '../contexts/useThemeLang';
import { supabase } from '../lib/supabaseClient';
import {
  isAdminRole,
  type CartItem,
  type Customer,
  type DiscountType,
  type FeedbackMessage,
  type PaymentMethod,
  type Product,
  type Promo,
  type ReceiptModalData,
  type Transaction,
  type TransactionItem,
} from '../types/pos';
import { formatRupiah, generateInvoiceNumber, formatErrorMessage } from '../utils/format';
import { canUseFeature } from '../utils/packageGate';
import { recordAuditLog } from '../utils/auditLog';
import {
  getSmartCashDenominations,
  publishCustomerDisplayLocal,
  publishCustomerDisplayWireless,
} from '../utils/customerDisplay';
import {
  generateScannerPairingCode,
  getPocketScannerTopic,
  type PocketScanAckPayload,
  type PocketScanPayload,
} from '../utils/pocketScanner';
import { calculateOrderPricing } from '../utils/pricing';
import {
  getOfflineQueue,
  saveOfflineSale,
  syncOfflineQueue,
} from '../utils/offlineQueue';
import BarcodeScanner from './BarcodeScanner';
import PosShiftBanner from './PosShiftBanner';

export interface PosCashierProps {
  products: Product[];
  onProductsChanged: () => Promise<void>;
  onCheckoutSuccess: (data: ReceiptModalData) => void;
  onGoToShift?: () => void;
}

function generatePairingCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function PosCashier({
  products,
  onProductsChanged,
  onCheckoutSuccess,
  onGoToShift,
}: PosCashierProps) {
  const { activeShift, profile, refreshShift } = useAuth();
  const { settings } = useStoreSettings();
  const { dict } = useThemeLang();
  const pDict = dict.pos;
  const isOwner = isAdminRole(profile?.role);
  const canHoldBill = canUseFeature(profile, 'hold_bill');
  const canSplitPay = canUseFeature(profile, 'split_payment');
  const canDynamicQris = canUseFeature(profile, 'dynamic_qris_pos');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashReceived, setCashReceived] = useState('');
  const [orderDiscountType, setOrderDiscountType] = useState<DiscountType>('nominal');
  const [orderDiscountValue, setOrderDiscountValue] = useState('');
  const [applyTaxOverride, setApplyTaxOverride] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  // Epik 2: Hold / Open Bill & Split Payment
  const [heldBills, setHeldBills] = useState<Array<{ id: string; bill_name: string; items: CartItem[]; subtotal: number; created_at: string }>>([]);
  const [showHeldModal, setShowHeldModal] = useState(false);
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splitCashInput, setSplitCashInput] = useState('');

  // Epik 7: Dynamic QRIS via Midtrans Core API
  const [qrisModalData, setQrisModalData] = useState<{
    orderId: string;
    qrUrl: string | null;
    qrString: string | null;
    status: string;
  } | null>(null);
  const [qrisLoading, setQrisLoading] = useState(false);

  // Sprint 11 Epik 1 & 2: CRM Member Loyalty (paid only) & Promo Voucher
  const canUseCrm = canUseFeature(profile, 'crm_loyalty');
  const canUsePromo = canUseFeature(profile, 'auto_promo_bundle');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [promos, setPromos] = useState<Promo[]>([]);
  const [voucherInput, setVoucherInput] = useState('');

  // Sprint 12 Epik 6 & 9: TwinScreen Customer Display & SpeedDesk Screen Lock
  const canTwinLocal = canUseFeature(profile, 'twinscreen_local');
  const canTwinWireless = canUseFeature(profile, 'twinscreen_wireless');
  const canPocketScanner = canUseFeature(profile, 'pocket_scanner');
  const [cfdPairingCode, setCfdPairingCode] = useState('');
  const [pocketScannerCode, setPocketScannerCode] = useState('');
  const [screenLocked, setScreenLocked] = useState(false);
  const [unlockPin, setUnlockPin] = useState('');
  const [lockError, setLockError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    if (canUseCrm) {
      void supabase
        .from('customers')
        .select('*')
        .order('name', { ascending: true })
        .limit(100)
        .then(({ data }) => {
          if (data) setCustomers(data as Customer[]);
        });
    }
    if (canUsePromo) {
      void supabase
        .from('promos')
        .select('*')
        .eq('is_active', true)
        .limit(50)
        .then(({ data }) => {
          if (data) setPromos(data as Promo[]);
        });
    }
  }, [canUseCrm, canUsePromo]);

  const handleManualSync = useCallback(async () => {
    if (!supabase) return;
    setIsSyncing(true);
    try {
      const res = await syncOfflineQueue(supabase);
      setOfflineQueueCount(getOfflineQueue().length);
      if (res.synced > 0) {
        setFeedback({
          type: 'success',
          text: `Berhasil menyinkronkan ${res.synced} transaksi offline ke server cloud!`,
        });
        await onProductsChanged();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: `Gagal sinkronisasi antrean: ${formatErrorMessage(err)}`,
      });
    } finally {
      setIsSyncing(false);
    }
  }, [onProductsChanged]);

  useEffect(() => {
    setOfflineQueueCount(getOfflineQueue().length);
    const onOnline = () => {
      handleManualSync();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [handleManualSync]);

  useEffect(() => {
    if (!canHoldBill || !supabase) return;
    supabase
      .from('held_bills')
      .select('id, bill_name, items, subtotal, created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error && Array.isArray(data)) {
          setHeldBills(
            data.map((row) => ({
              id: String(row.id),
              bill_name: String(row.bill_name || 'Antrean'),
              items: Array.isArray(row.items) ? (row.items as CartItem[]) : [],
              subtotal: Number(row.subtotal || 0),
              created_at: String(row.created_at || ''),
            }))
          );
        }
      });
  }, [canHoldBill]);

  async function handleHoldCurrentBill() {
    if (cart.length === 0 || !canHoldBill) return;
    const now = new Date();
    const label = `Antrean #${heldBills.length + 1} (${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})`;
    const newHeld = {
      id: `hold-${now.getTime()}`,
      bill_name: label,
      items: cart,
      subtotal: pricing.totalAmount,
      created_at: now.toISOString(),
    };
    if (supabase) {
      const { data } = await supabase
        .from('held_bills')
        .insert({
          bill_name: label,
          cashier_id: profile?.id || null,
          cashier_name: profile?.full_name || 'Kasir',
          items: cart,
          subtotal: pricing.totalAmount,
        })
        .select('id')
        .maybeSingle();
      if (data?.id) newHeld.id = String(data.id);
    }
    setHeldBills((prev) => [newHeld, ...prev]);
    setCart([]);
    setFeedback({ type: 'success', text: `Keranjang disimpan sementara sebagai "${label}".` });
  }

  async function handleRestoreHeldBill(billId: string) {
    const found = heldBills.find((b) => b.id === billId);
    if (!found) return;
    setCart(found.items);
    setHeldBills((prev) => prev.filter((b) => b.id !== billId));
    setShowHeldModal(false);
    if (supabase && !billId.startsWith('hold-')) {
      await supabase.from('held_bills').delete().eq('id', billId);
    }
    setFeedback({ type: 'success', text: `Antrean "${found.bill_name}" dimuat kembali ke keranjang.` });
  }

  async function handleCreateDynamicQris() {
    if (!canDynamicQris || !settings.midtrans_server_key || cart.length === 0) return;
    setQrisLoading(true);
    setFeedback(null);
    const orderId = generateInvoiceNumber();
    try {
      const res = await fetch('/api/pos/qris-dynamic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          grossAmount: totalAmount,
          serverKey: settings.midtrans_server_key,
          isProduction: Boolean(settings.midtrans_is_production),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal membuat QRIS Dinamis.');
      }
      setQrisModalData({
        orderId: data.orderId || orderId,
        qrUrl: data.qrUrl || null,
        qrString: data.qrString || null,
        status: data.transactionStatus || 'pending',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Gagal membuat QRIS Dinamis.' });
    } finally {
      setQrisLoading(false);
    }
  }

  async function handleCheckDynamicQrisStatus() {
    if (!qrisModalData || !settings.midtrans_server_key) return;
    setQrisLoading(true);
    try {
      const res = await fetch('/api/pos/qris-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: qrisModalData.orderId,
          serverKey: settings.midtrans_server_key,
          isProduction: Boolean(settings.midtrans_is_production),
        }),
      });
      const data = await res.json();
      if (data.isPaid) {
        setQrisModalData(null);
        await handleCheckout();
      } else {
        setQrisModalData((prev) => (prev ? { ...prev, status: data.transactionStatus || 'pending' } : null));
        setFeedback({ type: 'error', text: `Status QRIS masih "${data.transactionStatus || 'pending'}". Pembeli belum menyelesaikan scan.` });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Gagal mengecek status QRIS.' });
    } finally {
      setQrisLoading(false);
    }
  }

  const applyTax = applyTaxOverride ?? Boolean(settings.tax_enabled);

  const pricing = calculateOrderPricing({
    items: cart.map((item) => ({
      sell_price: item.sell_price,
      qty: item.qty,
      discount_type: item.discount_type || 'nominal',
      discount_value: item.discount_value || 0,
    })),
    discountType: orderDiscountType,
    discountValue: Number(orderDiscountValue) || 0,
    taxEnabled: Boolean(settings.tax_enabled),
    taxRate: Number(settings.tax_rate) || 0,
    applyTax,
  });

  const totalAmount = pricing.totalAmount;

  // Broadcast live cart / QRIS state to ALPHOS TwinScreen (/customer-display)
  useEffect(() => {
    if (!canTwinLocal) return;
    const activeMember = customers.find((c) => c.id === selectedCustomerId);
    const payload = {
      mode: qrisModalData
        ? ('qris' as const)
        : cart.length > 0
          ? ('cart' as const)
          : ('idle' as const),
      storeName: settings.store_name,
      items: cart.map((item) => ({
        name: item.name,
        qty: item.qty,
        price: item.sell_price,
        subtotal: item.sell_price * item.qty,
      })),
      subtotal: pricing.subtotalAmount,
      discount: pricing.orderDiscountAmount,
      total: totalAmount,
      memberName: activeMember?.name || null,
      qrisUrl: qrisModalData?.qrUrl || null,
      promos: promos.slice(0, 3).map((p) => ({ name: p.name, code: p.code })),
      updatedAt: 0,
    };
    publishCustomerDisplayLocal(payload);
    if (canTwinWireless && cfdPairingCode) {
      void publishCustomerDisplayWireless(supabase, cfdPairingCode, payload);
    }
  }, [
    canTwinLocal,
    canTwinWireless,
    cart,
    cfdPairingCode,
    customers,
    pricing.orderDiscountAmount,
    pricing.subtotalAmount,
    promos,
    qrisModalData,
    selectedCustomerId,
    settings.store_name,
    totalAmount,
  ]);

  function handleOpenTwinScreen() {
    if (!canTwinLocal) return;
    if (canTwinWireless && !cfdPairingCode) {
      setCfdPairingCode(generatePairingCode());
    }
    window.open('/customer-display', 'alphos_twinscreen', 'noopener,width=900,height=640');
  }

  // Sprint 13 Epik 9: Listen to wireless ALPHOS PocketScanner (/pocket-scanner)
  useEffect(() => {
    if (!canPocketScanner || !pocketScannerCode) return;
    const topic = getPocketScannerTopic(pocketScannerCode);

    const onIncomingScan = (payload: PocketScanPayload): PocketScanAckPayload => {
      const clean = (payload.barcode || '').trim();
      const matched = products.find((p) => p.barcode.toLowerCase() === clean.toLowerCase());
      if (matched) {
        handleBarcodeScan(matched.barcode);
        return { barcode: clean, found: true, productName: matched.name, price: matched.sell_price };
      }
      setFeedback({ type: 'error', text: `PocketScanner: barcode "${clean}" tidak ditemukan.` });
      return { barcode: clean, found: false };
    };

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(topic);
      bc.onmessage = (ev) => {
        if (ev.data?.type === 'scan' && ev.data.payload) {
          const ack = onIncomingScan(ev.data.payload as PocketScanPayload);
          bc?.postMessage({ type: 'ack', payload: ack });
        }
      };
    }

    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
    if (supabase) {
      channel = supabase.channel(topic);
      channel
        .on('broadcast', { event: 'scan_barcode' }, ({ payload }) => {
          const ack = onIncomingScan(payload as PocketScanPayload);
          void channel?.send({ type: 'broadcast', event: 'scan_ack', payload: ack });
        })
        .subscribe();
    }

    return () => {
      if (bc) bc.close();
      if (channel && supabase) void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canPocketScanner, pocketScannerCode, products]);

  function handleTogglePocketScanner() {
    if (!canPocketScanner) return;
    if (pocketScannerCode) {
      setPocketScannerCode('');
      return;
    }
    const nextCode = generateScannerPairingCode();
    setPocketScannerCode(nextCode);
    setFeedback({
      type: 'success',
      text: `PocketScanner aktif! Buka /pocket-scanner di HP lalu masukkan kode ${nextCode}.`,
    });
  }

  function handleUnlockScreen() {
    const expected = (settings.owner_pin || '123456').trim();
    if (unlockPin.trim() !== expected) {
      setLockError('PIN salah. Masukkan PIN Otorisasi Toko untuk membuka layar.');
      void recordAuditLog(supabase, {
        actorName: profile?.full_name || profile?.username || 'Kasir',
        actorRole: profile?.role || 'kasir',
        action: 'SCREEN_UNLOCK_FAILED',
        entity: 'pos_cashier',
        details: 'Percobaan buka kunci layar kasir dengan PIN salah',
      });
      return;
    }
    setScreenLocked(false);
    setUnlockPin('');
    setLockError('');
  }

  function handleApplyVoucher() {
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;
    const match = promos.find((p) => (p.code || '').toUpperCase() === code && p.is_active);
    if (!match) {
      setFeedback({ type: 'error', text: `Kode promo "${code}" tidak ditemukan atau tidak aktif.` });
      return;
    }
    if (pricing.subtotalAmount < match.min_purchase) {
      setFeedback({
        type: 'error',
        text: `Minimal belanja untuk promo "${match.name}" adalah ${formatRupiah(match.min_purchase)}.`,
      });
      return;
    }
    if (match.promo_type === 'voucher_percent') {
      setOrderDiscountType('percent');
      setOrderDiscountValue(String(Math.min(100, match.discount_value)));
    } else {
      setOrderDiscountType('nominal');
      setOrderDiscountValue(String(match.discount_value));
    }
    setFeedback({ type: 'success', text: `Promo "${match.name}" berhasil diterapkan!` });
  }

  const filteredProducts = useMemo(() => {
    const activeProducts = products.filter((p) => p.is_active !== false);
    const q = search.trim().toLowerCase();
    if (!q) return activeProducts;
    return activeProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    );
  }, [products, search]);

  const numericCash =
    paymentMethod === 'cash' ? Number(cashReceived) || 0 : totalAmount;
  const changeAmount = Math.max(0, numericCash - totalAmount);

  function updateItemDiscount(
    productId: string,
    discountType: DiscountType,
    discountValue: string
  ) {
    const parsed = Math.max(0, Number(discountValue) || 0);
    setCart((prev) =>
      prev.map((item) =>
        item.id === productId
          ? {
              ...item,
              discount_type: discountType,
              discount_value: discountType === 'percent' ? Math.min(100, parsed) : parsed,
            }
          : item
      )
    );
  }

  function resolveCartPrice(
    product: Product,
    qty: number,
    variantName?: string,
    unitName?: string
  ): number {
    const unit = product.units?.find((u) => u.name === unitName);
    const variant = product.variants?.find((v) => v.name === variantName);
    const variantDelta = variant?.price_delta || 0;
    if (unit) {
      return Math.max(0, unit.price + variantDelta);
    }
    const tiers = (product.wholesale_tiers || [])
      .slice()
      .sort((a, b) => b.min_qty - a.min_qty);
    const matchedTier = tiers.find((t) => qty >= t.min_qty);
    const base = matchedTier ? matchedTier.unit_price : product.sell_price;
    return Math.max(0, base + variantDelta);
  }

  function updateItemOption(
    productId: string,
    variantName: string | undefined,
    unitName: string | undefined
  ) {
    const sourceProduct = products.find((p) => p.id === productId);
    if (!sourceProduct) return;
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== productId) return item;
        const nextPrice = resolveCartPrice(sourceProduct, item.qty, variantName, unitName);
        return {
          ...item,
          sell_price: nextPrice,
          ...(variantName !== undefined ? { selected_variant: variantName } : {}),
          ...(unitName !== undefined ? { selected_unit: unitName } : {}),
        } as CartItem;
      })
    );
  }

  function addToCart(product: Product) {
    if (product.stock <= 0) {
      setFeedback({ type: 'error', text: `Stok "${product.name}" habis!` });
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.qty + 1 > product.stock) {
          setFeedback({
            type: 'error',
            text: `Stok "${product.name}" tersisa ${product.stock}.`,
          });
          return prev;
        }
        const nextQty = existing.qty + 1;
        const ext = existing as CartItem & { selected_variant?: string; selected_unit?: string };
        const nextPrice = resolveCartPrice(product, nextQty, ext.selected_variant, ext.selected_unit);
        setFeedback({ type: 'success', text: `+1 ${product.name}` });
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: nextQty, sell_price: nextPrice } : item
        );
      }
      const defaultVariant = product.variants?.[0]?.name;
      const initialPrice = resolveCartPrice(product, 1, defaultVariant, undefined);
      setFeedback({ type: 'success', text: `Ditambahkan: ${product.name}` });
      return [
        ...prev,
        {
          ...product,
          qty: 1,
          sell_price: initialPrice,
          ...(defaultVariant ? { selected_variant: defaultVariant } : {}),
        } as CartItem,
      ];
    });
  }

  function handleBarcodeScan(barcode: string) {
    const found = products.find(
      (p) => p.is_active !== false && p.barcode.toLowerCase() === barcode.toLowerCase()
    );
    if (!found) {
      setFeedback({
        type: 'error',
        text: `Barcode "${barcode}" tidak ditemukan di daftar produk.`,
      });
      return;
    }
    addToCart(found);
  }

  function updateQty(productId: string, delta: number) {
    const sourceProduct = products.find((p) => p.id === productId);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty > item.stock) {
            setFeedback({
              type: 'error',
              text: `Stok "${item.name}" hanya tersisa ${item.stock}.`,
            });
            return item;
          }
          const ext = item as CartItem & { selected_variant?: string; selected_unit?: string };
          const nextPrice = sourceProduct
            ? resolveCartPrice(sourceProduct, Math.max(1, nextQty), ext.selected_variant, ext.selected_unit)
            : item.sell_price;
          return { ...item, qty: nextQty, sell_price: nextPrice };
        })
        .filter((item) => item.qty > 0)
    );
  }

  function removeItem(productId: string) {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  }

  async function handleCheckout() {
    if (cart.length === 0) return;
    if (!supabase) {
      setFeedback({ type: 'error', text: 'Supabase belum dikonfigurasi.' });
      return;
    }
    if (!activeShift) {
      setFeedback({
        type: 'error',
        text: 'Shift belum dibuka. Buka shift terlebih dahulu sebelum melakukan transaksi.',
      });
      return;
    }
    if (paymentMethod === 'cash' && numericCash < totalAmount) {
      setFeedback({
        type: 'error',
        text: 'Uang tunai yang diterima kurang dari total belanja.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const invoiceNumber = generateInvoiceNumber();
      const rpcItems = cart.map((item) => ({
        product_id: item.id,
        qty: item.qty,
        discount_type: item.discount_type || 'nominal',
        discount_value: item.discount_value || 0,
      }));

      let isNetworkOutage = typeof navigator !== 'undefined' && !navigator.onLine;

      if (!isNetworkOutage) {
        try {
          const { data: rpcResult, error: rpcError } = await supabase.rpc('process_sale', {
            p_invoice_number: invoiceNumber,
            p_payment_method: paymentMethod,
            p_cash_received: numericCash,
            p_items: rpcItems,
            p_discount_type: orderDiscountType,
            p_discount_value: Number(orderDiscountValue) || 0,
            p_apply_tax: applyTax,
          });

          if (rpcError) {
            const errMsg = rpcError.message || '';
            if (
              errMsg.includes('Failed to fetch') ||
              errMsg.includes('network') ||
              errMsg.includes('NetworkError') ||
              errMsg.includes('Load failed')
            ) {
              isNetworkOutage = true;
            } else {
              if (errMsg.includes('SHIFT_REQUIRED')) {
                await refreshShift();
                throw new Error(
                  'Shift belum dibuka atau sudah ditutup. Silakan buka shift terlebih dahulu.'
                );
              }
              throw rpcError;
            }
          } else {
            const typedResult = rpcResult as {
              transaction: Transaction;
              items?: TransactionItem[];
            };

            const txData: Transaction = {
              ...typedResult.transaction,
              cashier_name: profile?.full_name || 'Kasir',
            };
            const receiptItems: TransactionItem[] = typedResult.items || [];

            const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || null;
            if (selectedCustomer && supabase) {
              const earnedPoints = Math.floor(totalAmount / 10000);
              void supabase
                .from('customers')
                .update({
                  points: (selectedCustomer.points || 0) + earnedPoints,
                  total_spent: Number(selectedCustomer.total_spent || 0) + totalAmount,
                  visit_count: (selectedCustomer.visit_count || 0) + 1,
                })
                .eq('id', selectedCustomer.id);
            }

            setCart([]);
            setCashReceived('');
            setOrderDiscountValue('');
            setOrderDiscountType('nominal');
            setVoucherInput('');
            setSelectedCustomerId('');
            setApplyTaxOverride(null);
            setFeedback({ type: 'success', text: `Transaksi ${invoiceNumber} berhasil!` });
            await onProductsChanged();
            onCheckoutSuccess({
              transaction: txData,
              items: receiptItems,
              customerPhone: selectedCustomer?.phone || null,
            });
            return;
          }
        } catch (fetchErr) {
          const fetchMsg = formatErrorMessage(fetchErr);
          if (
            fetchMsg.includes('Failed to fetch') ||
            fetchMsg.includes('network') ||
            fetchMsg.includes('NetworkError') ||
            fetchMsg.includes('Load failed')
          ) {
            isNetworkOutage = true;
          } else {
            throw fetchErr;
          }
        }
      }

      if (isNetworkOutage) {
        // Offline-First Queue Resilience
        const receiptItems: TransactionItem[] = cart.map((item, idx) => {
          const itemPricing = pricing.items[idx];
          return {
            id: `off-item-${Date.now()}-${idx}`,
            transaction_id: `off-tx-${Date.now()}`,
            product_id: item.id,
            product_name: item.name,
            price: item.sell_price,
            qty: item.qty,
            subtotal: itemPricing?.lineGross ?? item.sell_price * item.qty,
            discount_type: item.discount_type || 'nominal',
            discount_value: item.discount_value || 0,
            discount_amount: itemPricing?.itemDiscountAmount ?? 0,
          };
        });

        const txData: Transaction = {
          id: `off-tx-${Date.now()}`,
          invoice_number: invoiceNumber,
          cashier_id: profile?.id || '',
          cashier_name: profile?.full_name || 'Kasir',
          shift_id: activeShift.id,
          total_amount: pricing.totalAmount,
          subtotal_amount: pricing.subtotalAmount,
          discount_type: orderDiscountType,
          discount_value: Number(orderDiscountValue) || 0,
          discount_amount: pricing.orderDiscountAmount,
          tax_amount: pricing.taxAmount,
          payment_method: paymentMethod,
          cash_received: paymentMethod === 'cash' ? numericCash : pricing.totalAmount,
          change_amount: paymentMethod === 'cash' ? Math.max(0, numericCash - pricing.totalAmount) : 0,
          created_at: new Date().toISOString(),
          transaction_items: receiptItems,
        };

        saveOfflineSale({
          id: txData.id,
          invoice_number: invoiceNumber,
          payment_method: paymentMethod,
          cash_received: numericCash,
          items: rpcItems,
          discount_type: orderDiscountType,
          discount_value: Number(orderDiscountValue) || 0,
          apply_tax: applyTax,
          timestamp: new Date().toISOString(),
          transaction: txData,
          receipt_items: receiptItems,
        });

        setOfflineQueueCount(getOfflineQueue().length);
        setCart([]);
        setCashReceived('');
        setOrderDiscountValue('');
        setOrderDiscountType('nominal');
        setApplyTaxOverride(null);
        setFeedback({
          type: 'success',
          text: `Mode Offline-First: Transaksi ${invoiceNumber} tersimpan di antrean lokal. Struk belanja siap dicetak!`,
        });

        onCheckoutSuccess({
          transaction: txData,
          items: receiptItems,
        });
      }
    } catch (err) {
      const message = formatErrorMessage(err);
      setFeedback({
        type: 'error',
        text: `Gagal menyimpan transaksi: ${message}`,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pos-wrapper">
      {offlineQueueCount > 0 && (
        <div className="pos-offline-banner">
          <div className="pos-offline-banner-text">
            <WifiOff size={16} aria-hidden="true" />
            <span>
              {pDict.offlineQueueBanner.replace('{count}', String(offlineQueueCount))}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleManualSync}
            disabled={isSyncing}
          >
            {isSyncing ? pDict.syncingBtn : pDict.syncNowBtn}
          </button>
        </div>
      )}
      <PosShiftBanner onGoToShift={onGoToShift} onFeedback={setFeedback} />

      <div className="pos-layout">
        <div className="pos-left card">
          <h2>Scan & Pilih Produk</h2>
          <BarcodeScanner
            onScan={handleBarcodeScan}
            placeholder="Scan barcode produk untuk masuk keranjang..."
            buttonLabel="Tambah"
          />

          {feedback && (
            <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              {feedback.text}
            </div>
          )}

          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk atau barcode secara manual..."
              className="input"
            />
          </div>

          <div className="product-grid">
            {filteredProducts.length === 0 ? (
              <p className="muted-text">
                Belum ada produk yang cocok. Tambahkan produk terlebih dahulu di tab Produk & Stok.
              </p>
            ) : (
              filteredProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  className={`product-tile ${product.stock <= 0 ? 'out-of-stock' : ''}`}
                  onClick={() => addToCart(product)}
                  disabled={product.stock <= 0}
                >
                  <div className="product-tile-top">
                    <span className="badge">{product.category || 'Umum'}</span>
                    <span className={`stock-pill ${product.stock <= product.min_stock ? 'low' : ''}`}>
                      Stok: {product.stock}
                    </span>
                  </div>
                  <strong className="product-tile-name">{product.name}</strong>
                  <span className="product-tile-barcode">{product.barcode}</span>
                  <span className="product-tile-price">{formatRupiah(product.sell_price)}</span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="pos-right card">
          <div className="cart-header">
            <h2>
              <ShoppingCart size={20} /> Keranjang ({cart.reduce((s, i) => s + i.qty, 0)})
            </h2>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              {canTwinLocal && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleOpenTwinScreen}
                  title="Buka Layar Pelanggan (ALPHOS TwinScreen)"
                >
                  <Monitor size={14} /> {cfdPairingCode ? `TwinScreen (${cfdPairingCode})` : 'Layar Pelanggan'}
                </button>
              )}
              {canPocketScanner && (
                <button
                  type="button"
                  className={`btn btn-sm ${pocketScannerCode ? 'btn-primary' : 'btn-outline'}`}
                  onClick={handleTogglePocketScanner}
                  title="Hubungkan HP sebagai Pistol Barcode Nirkabel (/pocket-scanner)"
                >
                  <QrCode size={14} /> {pocketScannerCode ? `Scanner HP (${pocketScannerCode})` : 'PocketScanner'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setScreenLocked(true);
                  setUnlockPin('');
                  setLockError('');
                }}
                title="Kunci Layar Kasir Sementara (Mode Parkir)"
              >
                <Lock size={14} /> Kunci
              </button>
              {canHoldBill && heldBills.length > 0 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowHeldModal(true)}
                >
                  <PlayCircle size={14} /> Antrean ({heldBills.length})
                </button>
              )}
              {canHoldBill && cart.length > 0 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleHoldCurrentBill}
                >
                  <PauseCircle size={14} /> Tahan Nota
                </button>
              )}
              {cart.length > 0 && (
                <button
                  type="button"
                  className="btn btn-text-danger btn-sm"
                  onClick={() => setCart([])}
                >
                  Kosongkan
                </button>
              )}
            </div>
          </div>

          <div className="cart-list">
            {cart.length === 0 ? (
              <div className="empty-cart">
                <ShoppingCart size={36} />
                <p>Keranjang masih kosong. Scan barcode atau klik produk di sebelah kiri.</p>
              </div>
            ) : (
              cart.map((item, idx) => {
                const line = pricing.items[idx];
                const itemDiscType = item.discount_type || 'nominal';
                const itemDiscVal = item.discount_value || 0;
                return (
                  <div key={item.id} className="cart-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div className="cart-item-info">
                        <strong>{item.name}</strong>
                        <span className="muted-text">
                          {formatRupiah(item.sell_price)} × {item.qty} ={' '}
                          <b>{formatRupiah(line?.lineNet ?? item.sell_price * item.qty)}</b>
                          {line && line.itemDiscountAmount > 0 && (
                            <span style={{ marginLeft: 6, color: 'var(--danger)' }}>
                              (-{formatRupiah(line.itemDiscountAmount)})
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="cart-item-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => updateQty(item.id, -1)}
                          aria-label="Kurangi jumlah"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="qty-value">{item.qty}</span>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => updateQty(item.id, 1)}
                          aria-label="Tambah jumlah"
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => removeItem(item.id)}
                          aria-label="Hapus item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    {((item.variants && item.variants.length > 0) ||
                      (item.units && item.units.length > 0)) && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {item.variants && item.variants.length > 0 && (
                          <select
                            className="input"
                            style={{ flex: 1, minWidth: 100, padding: '3px 6px', fontSize: '0.78rem' }}
                            value={(item as CartItem & { selected_variant?: string }).selected_variant || ''}
                            onChange={(e) =>
                              updateItemOption(
                                item.id,
                                e.target.value,
                                (item as CartItem & { selected_unit?: string }).selected_unit
                              )
                            }
                            aria-label={`Varian ${item.name}`}
                          >
                            {item.variants.map((v) => (
                              <option key={v.id} value={v.name}>
                                Varian: {v.name} {v.price_delta ? `(+${formatRupiah(v.price_delta)})` : ''}
                              </option>
                            ))}
                          </select>
                        )}
                        {item.units && item.units.length > 0 && (
                          <select
                            className="input"
                            style={{ flex: 1, minWidth: 100, padding: '3px 6px', fontSize: '0.78rem' }}
                            value={(item as CartItem & { selected_unit?: string }).selected_unit || ''}
                            onChange={(e) =>
                              updateItemOption(
                                item.id,
                                (item as CartItem & { selected_variant?: string }).selected_variant,
                                e.target.value
                              )
                            }
                            aria-label={`Satuan ${item.name}`}
                          >
                            <option value="">Satuan: Ecer (1x)</option>
                            {item.units.map((u) => (
                              <option key={u.id} value={u.name}>
                                {u.name} ({u.multiplier}x - {formatRupiah(u.price)})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <span className="muted-text" style={{ fontSize: '0.78rem', minWidth: 80, display: 'flex', alignItems: 'center', gap: 4 }}>
                        {!isOwner && (
                          <span title={pDict.cashierDiscountLockedTitle} style={{ display: 'inline-flex' }}>
                            <Lock size={11} className="pos-lock-icon" aria-hidden="true" />
                          </span>
                        )}
                        {pDict.itemDiscount}:
                      </span>
                      {isOwner ? (
                        <>
                          <select
                            value={itemDiscType}
                            onChange={(e) =>
                              updateItemDiscount(
                                item.id,
                                e.target.value as DiscountType,
                                String(itemDiscVal)
                              )
                            }
                            className="input"
                            style={{ width: 72, padding: '4px 6px', fontSize: '0.8rem' }}
                          >
                            <option value="nominal">Rp</option>
                            <option value="percent">%</option>
                          </select>
                          <input
                            type="number"
                            min="0"
                            max={itemDiscType === 'percent' ? 100 : undefined}
                            value={itemDiscVal === 0 ? '' : itemDiscVal}
                            onChange={(e) =>
                              updateItemDiscount(item.id, itemDiscType, e.target.value)
                            }
                            placeholder="0"
                            className="input"
                            style={{ flex: 1, padding: '4px 8px', fontSize: '0.82rem' }}
                          />
                        </>
                      ) : (
                        <div style={{ display: 'flex', gap: 4 }}>
                          {[0, 5, 10].map((disc) => (
                            <button
                              key={disc}
                              type="button"
                              className={`chip ${itemDiscVal === disc && itemDiscType === 'percent' ? 'active' : ''}`}
                              style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                              onClick={() => updateItemDiscount(item.id, 'percent', String(disc))}
                            >
                              {disc === 0 ? '0%' : `${disc}%`}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="checkout-box">
            {cart.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span className="muted-text" style={{ fontSize: '0.82rem', minWidth: 96, display: 'flex', alignItems: 'center', gap: 4 }}>
                    {!isOwner && (
                      <span title={pDict.orderDiscountLockedTitle} style={{ display: 'inline-flex' }}>
                        <Lock size={12} className="pos-lock-icon" aria-hidden="true" />
                      </span>
                    )}
                    {pDict.orderDiscount}:
                  </span>
                  {isOwner ? (
                    <>
                      <select
                        value={orderDiscountType}
                        onChange={(e) => setOrderDiscountType(e.target.value as DiscountType)}
                        className="input"
                        style={{ width: 72, padding: '6px 8px', fontSize: '0.84rem' }}
                      >
                        <option value="nominal">Rp</option>
                        <option value="percent">%</option>
                      </select>
                      <input
                        type="number"
                        min="0"
                        max={orderDiscountType === 'percent' ? 100 : undefined}
                        value={orderDiscountValue}
                        onChange={(e) => setOrderDiscountValue(e.target.value)}
                        placeholder="0"
                        className="input"
                        style={{ flex: 1, padding: '6px 8px', fontSize: '0.84rem' }}
                      />
                    </>
                  ) : (
                    <div style={{ display: 'flex', gap: 5 }}>
                      {[0, 5, 10, 15].map((disc) => (
                        <button
                          key={disc}
                          type="button"
                          className={`chip ${orderDiscountValue === String(disc) && orderDiscountType === 'percent' ? 'active' : ''}`}
                          style={{ padding: '3px 9px', fontSize: '0.78rem' }}
                          onClick={() => {
                            setOrderDiscountType('percent');
                            setOrderDiscountValue(disc === 0 ? '' : String(disc));
                          }}
                        >
                          {disc === 0 ? '0%' : `${disc}%`}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {canUseCrm && customers.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className="muted-text" style={{ fontSize: '0.8rem', minWidth: 80 }}>
                      Member:
                    </span>
                    <select
                      className="input"
                      style={{ flex: 1, padding: '5px 8px', fontSize: '0.82rem' }}
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      aria-label="Pilih Member Pelanggan"
                    >
                      <option value="">Pelanggan Umum (Non-Member)</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.points} pts)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {canUsePromo && promos.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className="muted-text" style={{ fontSize: '0.8rem', minWidth: 80 }}>
                      Voucher:
                    </span>
                    <input
                      type="text"
                      className="input"
                      style={{ flex: 1, padding: '5px 8px', fontSize: '0.82rem' }}
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                      placeholder="Kode promo..."
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={handleApplyVoucher}
                    >
                      Pakai
                    </button>
                  </div>
                )}

                {settings.tax_enabled && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={applyTax}
                      onChange={(e) => setApplyTaxOverride(e.target.checked)}
                    />
                    <span>
                      {pDict.applyTax} ({settings.tax_rate}%)
                    </span>
                  </label>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span className="muted-text">{pDict.subtotal}</span>
                  <span>{formatRupiah(pricing.subtotalAmount)}</span>
                </div>
                {pricing.orderDiscountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--danger)' }}>
                    <span>{pDict.orderDiscount}</span>
                    <span>-{formatRupiah(pricing.orderDiscountAmount)}</span>
                  </div>
                )}
                {pricing.taxAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span className="muted-text">
                      {pDict.tax} ({pricing.taxRate}%)
                    </span>
                    <span>{formatRupiah(pricing.taxAmount)}</span>
                  </div>
                )}
              </div>
            )}

            <div className="total-row">
              <span>{pDict.grandTotal}</span>
              <strong>{formatRupiah(totalAmount)}</strong>
            </div>

            <div className="payment-methods">
              {(['cash', 'qris', 'transfer'] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  className={`chip ${paymentMethod === method ? 'active' : ''}`}
                  onClick={() => setPaymentMethod(method)}
                >
                  {method.toUpperCase()}
                </button>
              ))}
              {canSplitPay && cart.length > 0 && (
                <button
                  type="button"
                  className={`chip ${splitEnabled ? 'active' : ''}`}
                  onClick={() => setSplitEnabled((prev) => !prev)}
                >
                  <Split size={13} /> Split Pay
                </button>
              )}
            </div>

            {splitEnabled && canSplitPay && cart.length > 0 && (
              <div className="cash-section" style={{ marginBottom: '10px' }}>
                <label>
                  Nominal Tunai (Split), Sisa {formatRupiah(Math.max(0, totalAmount - (Number(splitCashInput) || 0)))} via QRIS/Transfer
                  <input
                    type="number"
                    min="0"
                    max={totalAmount}
                    value={splitCashInput}
                    onChange={(e) => setSplitCashInput(e.target.value)}
                    placeholder="Nominal tunai sebagian..."
                    className="input"
                  />
                </label>
              </div>
            )}

            {paymentMethod === 'qris' && canDynamicQris && settings.midtrans_server_key && cart.length > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginBottom: '10px', width: '100%' }}
                onClick={handleCreateDynamicQris}
                disabled={qrisLoading || !activeShift}
              >
                <QrCode size={15} />
                <span>{qrisLoading ? 'Membuat QRIS...' : 'Tampilkan QRIS Dinamis (Auto-Lunas)'}</span>
              </button>
            )}

            {paymentMethod === 'cash' && (
              <div className="cash-section">
                <label>
                  Uang Diterima (Rp)
                  <input
                    type="number"
                    min="0"
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    placeholder="Masukkan nominal bayar..."
                    className="input"
                  />
                </label>
                <div className="quick-cash">
                  {(getSmartCashDenominations(totalAmount).length > 0
                    ? getSmartCashDenominations(totalAmount)
                    : [20000, 50000, 100000]
                  ).map((val) => (
                    <button
                      key={val}
                      type="button"
                      className="chip"
                      onClick={() => setCashReceived(String(val))}
                    >
                      {val === totalAmount && totalAmount > 0 ? `Pas (${formatRupiah(val)})` : formatRupiah(val)}
                    </button>
                  ))}
                </div>
                <div className="change-row">
                  <span>Kembalian</span>
                  <strong>{formatRupiah(changeAmount)}</strong>
                </div>
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={cart.length === 0 || submitting || !activeShift}
              onClick={handleCheckout}
            >
              <CheckCircle2 size={18} />
              <span>
                {!activeShift
                  ? pDict.openShiftToPayBtn
                  : submitting
                    ? pDict.processingBtn
                    : pDict.checkoutBtn}
              </span>
            </button>
          </div>
        </div>
      </div>

      {showHeldModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setShowHeldModal(false)}>
          <div className="modal-card" style={{ maxWidth: '480px', width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Daftar Antrean Nota Tersimpan</h3>
            {heldBills.length === 0 ? (
              <p className="muted-text">Tidak ada antrean tersimpan.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {heldBills.map((bill) => (
                  <div key={bill.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: '8px' }}>
                    <div>
                      <strong>{bill.bill_name}</strong>
                      <div className="muted-text" style={{ fontSize: '0.8rem' }}>
                        {bill.items.length} item • {formatRupiah(bill.subtotal)}
                      </div>
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleRestoreHeldBill(bill.id)}>
                      <PlayCircle size={14} /> Muat
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {qrisModalData && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setQrisModalData(null)}>
          <div className="modal-card" style={{ maxWidth: '420px', width: '100%', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Scan QRIS Dinamis Midtrans</h3>
            <p className="muted-text" style={{ fontSize: '0.85rem' }}>
              Order #{qrisModalData.orderId} • Total: <strong>{formatRupiah(totalAmount)}</strong>
            </p>
            {qrisModalData.qrUrl ? (
              <img src={qrisModalData.qrUrl} alt="QRIS Dinamis" width={220} height={220} style={{ margin: '10px auto', borderRadius: '8px', border: '1px solid var(--border)' }} />
            ) : (
              <p className="muted-text">QRIS aktif (status: {qrisModalData.status})</p>
            )}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '14px' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setQrisModalData(null)}>
                Tutup
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleCheckDynamicQrisStatus} disabled={qrisLoading}>
                <RefreshCw size={14} /> {qrisLoading ? 'Mengecek...' : 'Cek Status Pembayaran'}
              </button>
            </div>
          </div>
        </div>
      )}
      {screenLocked && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Layar Kasir Terkunci">
          <div className="modal-card" style={{ maxWidth: '360px', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px', color: 'var(--primary)' }}>
              <Lock size={30} />
            </div>
            <h3 style={{ margin: '0 0 6px' }}>Layar Kasir Terkunci</h3>
            <p className="muted-text" style={{ margin: '0 0 14px', fontSize: '0.84rem' }}>
              Keranjang belanja Anda aman tersimpan. Masukkan PIN Otorisasi Toko untuk melanjutkan.
            </p>
            {lockError && <div className="alert alert-error">{lockError}</div>}
            <input
              type="password"
              className="input"
              maxLength={8}
              value={unlockPin}
              onChange={(e) => setUnlockPin(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleUnlockScreen();
              }}
              placeholder="Masukkan PIN (default: 123456)"
              style={{ textAlign: 'center', letterSpacing: '0.2em', marginBottom: '12px' }}
            />
            <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={handleUnlockScreen}>
              Buka Kunci Kasir
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
