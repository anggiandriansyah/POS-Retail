import type { Profile } from '../types/pos';

export type EffectiveTier = 'gen_alpha' | 'gen_beta' | 'gen_gamma';

export type GatedFeature =
  | 'custom_receipt_logo'
  | 'hold_bill'
  | 'product_variants'
  | 'crm_loyalty'
  | 'whatsapp_receipt'
  | 'bulk_csv_import'
  | 'expiry_alert'
  | 'receipt_themes'
  | 'twinscreen_local'
  | 'split_payment'
  | 'pin_return_void'
  | 'multi_unit_wholesale'
  | 'supplier_po_hpp'
  | 'barcode_labels'
  | 'dynamic_qris_pos'
  | 'opex_net_profit'
  | 'auto_promo_bundle'
  | 'multi_branch_transfer'
  | 'audit_log'
  | 'stock_opname'
  | 'twinscreen_wireless'
  | 'stock_iq'
  | 'staff_trust'
  | 'financial_pdf_report';

const BETA_FEATURES = new Set<GatedFeature>([
  'custom_receipt_logo',
  'hold_bill',
  'product_variants',
  'crm_loyalty',
  'whatsapp_receipt',
  'bulk_csv_import',
  'expiry_alert',
  'receipt_themes',
  'twinscreen_local',
]);

export function resolveEffectiveTier(profile: Profile | null | undefined): EffectiveTier {
  if (!profile) return 'gen_alpha';
  if (profile.role === 'superadmin') return 'gen_gamma';
  const raw = (profile.subscription_tier || '').toLowerCase();
  if (raw === 'gen_gamma') return 'gen_gamma';
  if (raw === 'gen_beta') return 'gen_beta';
  return 'gen_alpha';
}

export function canUseFeature(
  profile: Profile | null | undefined,
  feature: GatedFeature
): boolean {
  const tier = resolveEffectiveTier(profile);
  if (tier === 'gen_gamma') return true;
  if (tier === 'gen_beta') return BETA_FEATURES.has(feature);
  return false;
}

export function requiredTierLabel(feature: GatedFeature): string {
  return BETA_FEATURES.has(feature) ? 'Gen Beta / Gen Gamma' : 'Gen Gamma';
}
