export type UserRole = 'owner' | 'kasir' | 'admin' | 'user' | 'superadmin';

export function isAdminRole(role?: string | null): boolean {
  return role === 'owner' || role === 'admin' || role === 'superadmin';
}

export function isSuperAdminRole(role?: string | null): boolean {
  return role === 'superadmin';
}

export type DiscountType = 'nominal' | 'percent';

export type ShiftStatus = 'OPEN' | 'CLOSED';

export type PettyCashType = 'IN' | 'OUT';

export type StockRequestStatus = 'PENDING' | 'APPROVED' | 'RESTOCKED' | 'REJECTED';

export type PaymentMethod = 'cash' | 'qris' | 'transfer';

export type ReceiptTheme = 'thermal_classic' | 'wholesale_tabular' | 'eco_slim';

export type BillingCycle = 'free' | 'monthly' | 'yearly' | 'lifetime';
export type SubscriptionStatus = 'trial' | 'active' | 'grace' | 'free';

export interface PlatformPricingConfig {
  id: number;
  lifetime_promo_active: boolean;
  lifetime_promo_quota: number;
  lifetime_promo_claimed: number;
  beta_monthly_price: number;
  beta_yearly_price: number;
  beta_lifetime_price: number;
  beta_lifetime_promo_price: number;
  gamma_monthly_price: number;
  gamma_yearly_price: number;
  gamma_lifetime_price: number;
  gamma_lifetime_promo_price: number;
  updated_at?: string;
}

export interface SubscriptionInvoice {
  id: string;
  owner_id?: string | null;
  invoice_no: string;
  store_name: string;
  owner_email?: string | null;
  package_tier: string;
  billing_cycle: BillingCycle | string;
  amount: number;
  is_promo_price?: boolean;
  midtrans_order_id?: string | null;
  period_start: string;
  period_end?: string | null;
  paid_at: string;
  created_at: string;
}

export interface StoreSettings {
  id?: number;
  store_name: string;
  address: string;
  phone: string;
  footer_note: string;
  receipt_logo_url?: string | null;
  receipt_theme?: ReceiptTheme;
  print_cashier_copy?: boolean;
  min_margin_percent?: number;
  price_rounding_step?: number;
  owner_pin?: string | null;
  midtrans_server_key?: string | null;
  midtrans_client_key?: string | null;
  midtrans_is_production?: boolean;
  tax_enabled: boolean;
  tax_rate: number;
  updated_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  price_delta: number;
}

export interface ProductUnit {
  id: string;
  name: string;
  multiplier: number; // e.g. Dus = 12 pcs
  price: number;
}

export interface WholesaleTier {
  min_qty: number;
  unit_price: number;
}

export interface FeedbackMessage {
  type: 'error' | 'success';
  text: string;
}

export interface Product {
  id: string;
  barcode: string;
  name: string;
  category: string | null;
  buy_price: number;
  sell_price: number;
  stock: number;
  min_stock: number;
  variants?: ProductVariant[];
  units?: ProductUnit[];
  wholesale_tiers?: WholesaleTier[];
  expiry_date?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface HeldBillItem {
  product_id: string;
  barcode: string;
  product_name: string;
  price: number;
  qty: number;
  variant_name?: string;
  unit_name?: string;
  unit_multiplier?: number;
}

export interface HeldBill {
  id: string;
  bill_name: string;
  cashier_id?: string | null;
  cashier_name?: string | null;
  items: HeldBillItem[];
  subtotal: number;
  notes?: string | null;
  created_at: string;
}

export interface TransactionReturn {
  id: string;
  transaction_id?: string | null;
  invoice_number: string;
  reason: string;
  refund_amount: number;
  refund_method: string;
  authorized_by?: string | null;
  items: Array<{ product_id?: string; product_name: string; qty: number; subtotal: number }>;
  created_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
  created_at?: string;
}

export interface PurchaseOrderItem {
  product_id: string;
  product_name: string;
  qty: number;
  unit_cost: number;
  subtotal: number;
}

export interface PurchaseOrder {
  id: string;
  po_number: string;
  supplier_id?: string | null;
  supplier_name: string;
  items: PurchaseOrderItem[];
  total_cost: number;
  status: 'DRAFT' | 'ORDERED' | 'RECEIVED';
  notes?: string | null;
  received_at?: string | null;
  created_at: string;
}

export interface OperationalExpense {
  id: string;
  category: string;
  description?: string | null;
  amount: number;
  expense_date: string;
  created_at?: string;
}

export interface Profile {
  id: string;
  full_name: string;
  username?: string | null;
  email?: string | null;
  phone?: string | null;
  store_name?: string | null;
  role: UserRole;
  owner_id?: string | null;
  created_by?: string | null;
  is_active?: boolean;
  subscription_tier?: 'gen_alpha' | 'gen_beta' | 'gen_gamma' | string | null;
  subscription_status?: SubscriptionStatus | string | null;
  billing_cycle?: BillingCycle | string | null;
  trial_ends_at?: string | null;
  subscription_expires_at?: string | null;
  referral_code?: string | null;
  referred_by_code?: string | null;
  terms_accepted?: boolean;
  terms_version?: string | null;
  terms_accepted_at?: string | null;
  active_device_id?: string | null;
  active_device_name?: string | null;
  active_session_token?: string | null;
  last_heartbeat_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Shift {
  id: string;
  cashier_id: string;
  status: ShiftStatus | string;
  opening_cash: number;
  expected_cash?: number | null;
  actual_cash?: number | null;
  discrepancy?: number | null;
  notes?: string | null;
  opened_at: string;
  closed_at?: string | null;
  cashier?: {
    full_name: string;
  } | null;
}

export interface PettyCashLog {
  id: string;
  shift_id: string;
  cashier_id: string;
  type: PettyCashType | string;
  amount: number;
  category: string;
  description?: string | null;
  created_at: string;
}

export interface TransactionItem {
  id?: string;
  transaction_id?: string;
  product_id?: string;
  product_name: string;
  price: number;
  cost_price?: number | null;
  qty: number;
  subtotal: number;
  discount_type?: DiscountType | string;
  discount_value?: number;
  discount_amount?: number;
}

export interface Transaction {
  id: string;
  invoice_number: string;
  cashier_id?: string;
  cashier_name?: string | null;
  shift_id?: string | null;
  payment_method: string;
  subtotal_amount?: number;
  discount_type?: DiscountType | string;
  discount_value?: number;
  discount_amount?: number;
  tax_rate?: number;
  tax_amount?: number;
  total_amount: number;
  cash_received: number;
  change_amount: number;
  created_at: string;
  transaction_items?: TransactionItem[];
  cashier?: {
    full_name: string;
  } | null;
}

export interface StockRequest {
  id: string;
  requested_by: string;
  product_id?: string | null;
  product_name: string;
  requested_qty: number;
  note?: string | null;
  status: StockRequestStatus | string;
  created_at: string;
  resolved_at?: string | null;
}

export interface StockLog {
  id: string;
  product_id: string;
  type: 'in' | 'out' | string;
  qty: number;
  note?: string | null;
  created_at: string;
  products?: {
    name: string;
    barcode: string;
  } | null;
}

export interface PublicReceipt {
  id?: string;
  invoice_number: string;
  created_at: string;
  cashier_name?: string | null;
  payment_method: string;
  subtotal_amount?: number;
  discount_type?: DiscountType | string;
  discount_value?: number;
  discount_amount?: number;
  tax_rate?: number;
  tax_amount?: number;
  total_amount: number;
  cash_received: number;
  change_amount: number;
  items?: TransactionItem[];
  store_settings?: StoreSettings | null;
}

export interface CartItem extends Product {
  qty: number;
  discount_type?: DiscountType;
  discount_value?: number;
}

export interface ReceiptModalData {
  transaction: Transaction | PublicReceipt;
  items: TransactionItem[];
  customerPhone?: string | null;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  points: number;
  total_spent: number;
  visit_count: number;
  notes?: string | null;
  created_at: string;
}

export type PromoType = 'voucher_percent' | 'voucher_nominal' | 'buy_x_get_y' | 'bundle';

export interface Promo {
  id: string;
  name: string;
  code?: string | null;
  promo_type: PromoType;
  discount_value: number;
  min_purchase: number;
  min_qty: number;
  free_qty: number;
  is_active: boolean;
  created_at: string;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  phone?: string | null;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
}

export interface BranchStockTransfer {
  id: string;
  from_branch_id?: string | null;
  from_branch_name: string;
  to_branch_id?: string | null;
  to_branch_name: string;
  product_id?: string | null;
  product_name: string;
  qty: number;
  note?: string | null;
  created_by?: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  branch_name?: string | null;
  actor_name: string;
  actor_role: string;
  action: string;
  entity: string;
  details?: string | null;
  created_at: string;
}

export interface StockOpnameItem {
  product_id: string;
  product_name: string;
  barcode: string;
  system_stock: number;
  physical_stock: number;
  diff_qty: number;
  buy_price: number;
  diff_value: number;
}

export interface StockOpname {
  id: string;
  opname_code: string;
  counted_by: string;
  authorized_by: string;
  total_items: number;
  total_diff_qty: number;
  total_diff_value: number;
  items: StockOpnameItem[];
  notes?: string | null;
  created_at: string;
}
