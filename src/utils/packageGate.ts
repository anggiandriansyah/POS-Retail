import type { Profile } from '../types/pos';

const GRACE_PERIOD_DAYS = 3;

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
  | 'pocket_scanner'
  | 'price_shield'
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
  'pocket_scanner',
  'price_shield',
]);

export interface SubscriptionLifecycleInfo {
  effectiveTier: EffectiveTier;
  rawTier: EffectiveTier;
  state: 'superadmin' | 'lifetime' | 'trial' | 'active' | 'grace' | 'free';
  daysRemaining: number | null;
  graceDaysRemaining: number | null;
  expiresAtIso: string | null;
  shouldRemindRenewal: boolean;
  isDowngradedToAlpha: boolean;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function evaluateSubscriptionLifecycle(
  profile: Profile | null | undefined,
  nowMs: number = Date.now()
): SubscriptionLifecycleInfo {
  if (!profile) {
    return {
      effectiveTier: 'gen_alpha',
      rawTier: 'gen_alpha',
      state: 'free',
      daysRemaining: null,
      graceDaysRemaining: null,
      expiresAtIso: null,
      shouldRemindRenewal: false,
      isDowngradedToAlpha: false,
    };
  }

  if (profile.role === 'superadmin') {
    return {
      effectiveTier: 'gen_gamma',
      rawTier: 'gen_gamma',
      state: 'superadmin',
      daysRemaining: null,
      graceDaysRemaining: null,
      expiresAtIso: null,
      shouldRemindRenewal: false,
      isDowngradedToAlpha: false,
    };
  }

  const rawStr = (profile.subscription_tier || '').toLowerCase();
  const rawTier: EffectiveTier =
    rawStr === 'gen_gamma' ? 'gen_gamma' : rawStr === 'gen_beta' ? 'gen_beta' : 'gen_alpha';
  const billingCycle = (profile.billing_cycle || '').toLowerCase();
  const status = (profile.subscription_status || '').toLowerCase();

  // Lifetime paid tier never expires
  if (billingCycle === 'lifetime' && rawTier !== 'gen_alpha') {
    return {
      effectiveTier: rawTier,
      rawTier,
      state: 'lifetime',
      daysRemaining: null,
      graceDaysRemaining: null,
      expiresAtIso: null,
      shouldRemindRenewal: false,
      isDowngradedToAlpha: false,
    };
  }

  // Trial lifecycle (30-day Reverse Trial -> Gen Gamma, soft-downgrade to Gen Alpha on expiry)
  if (status === 'trial' && profile.trial_ends_at) {
    const endMs = new Date(profile.trial_ends_at).getTime();
    if (!Number.isNaN(endMs)) {
      const diffDays = Math.ceil((endMs - nowMs) / MS_PER_DAY);
      if (diffDays > 0) {
        return {
          effectiveTier: rawTier === 'gen_alpha' ? 'gen_gamma' : rawTier,
          rawTier: rawTier === 'gen_alpha' ? 'gen_gamma' : rawTier,
          state: 'trial',
          daysRemaining: diffDays,
          graceDaysRemaining: null,
          expiresAtIso: profile.trial_ends_at,
          shouldRemindRenewal: diffDays <= 7,
          isDowngradedToAlpha: false,
        };
      }
      // Trial expired -> safe soft-downgrade to Gen Alpha (cashier keeps working, data preserved)
      return {
        effectiveTier: 'gen_alpha',
        rawTier,
        state: 'free',
        daysRemaining: 0,
        graceDaysRemaining: null,
        expiresAtIso: profile.trial_ends_at,
        shouldRemindRenewal: true,
        isDowngradedToAlpha: true,
      };
    }
  }

  // Paid timed subscription with H+3 Grace Period
  if (rawTier !== 'gen_alpha' && profile.subscription_expires_at) {
    const endMs = new Date(profile.subscription_expires_at).getTime();
    if (!Number.isNaN(endMs)) {
      const diffMs = endMs - nowMs;
      if (diffMs > 0) {
        const daysRemaining = Math.ceil(diffMs / MS_PER_DAY);
        return {
          effectiveTier: rawTier,
          rawTier,
          state: 'active',
          daysRemaining,
          graceDaysRemaining: null,
          expiresAtIso: profile.subscription_expires_at,
          shouldRemindRenewal: daysRemaining <= 7,
          isDowngradedToAlpha: false,
        };
      }

      const graceEndMs = endMs + GRACE_PERIOD_DAYS * MS_PER_DAY;
      if (nowMs <= graceEndMs) {
        const graceDaysRemaining = Math.max(1, Math.ceil((graceEndMs - nowMs) / MS_PER_DAY));
        return {
          effectiveTier: rawTier,
          rawTier,
          state: 'grace',
          daysRemaining: 0,
          graceDaysRemaining,
          expiresAtIso: profile.subscription_expires_at,
          shouldRemindRenewal: true,
          isDowngradedToAlpha: false,
        };
      }

      // Past H+3 grace period -> safe soft-downgrade to Gen Alpha
      return {
        effectiveTier: 'gen_alpha',
        rawTier,
        state: 'free',
        daysRemaining: 0,
        graceDaysRemaining: 0,
        expiresAtIso: profile.subscription_expires_at,
        shouldRemindRenewal: true,
        isDowngradedToAlpha: true,
      };
    }
  }

  // Legacy active profile without expiry date keeps its rawTier
  return {
    effectiveTier: rawTier,
    rawTier,
    state: rawTier === 'gen_alpha' ? 'free' : 'active',
    daysRemaining: null,
    graceDaysRemaining: null,
    expiresAtIso: null,
    shouldRemindRenewal: false,
    isDowngradedToAlpha: false,
  };
}

export function resolveEffectiveTier(
  profile: Profile | null | undefined,
  nowMs?: number
): EffectiveTier {
  return evaluateSubscriptionLifecycle(profile, nowMs).effectiveTier;
}

export function canUseFeature(
  profile: Profile | null | undefined,
  feature: GatedFeature,
  nowMs?: number
): boolean {
  const tier = resolveEffectiveTier(profile, nowMs);
  if (tier === 'gen_gamma') return true;
  if (tier === 'gen_beta') return BETA_FEATURES.has(feature);
  return false;
}
