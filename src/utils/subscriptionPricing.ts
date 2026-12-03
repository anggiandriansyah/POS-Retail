import type { BillingCycle, PlatformPricingConfig } from '../types/pos';

export type PaidTier = 'gen_beta' | 'gen_gamma';

export const DEFAULT_PRICING_CONFIG: PlatformPricingConfig = {
  id: 1,
  lifetime_promo_active: true,
  lifetime_promo_quota: 100,
  lifetime_promo_claimed: 0,
  beta_monthly_price: 20000,
  beta_yearly_price: 150000,
  beta_lifetime_price: 399000,
  beta_lifetime_promo_price: 249000,
  gamma_monthly_price: 30000,
  gamma_yearly_price: 249000,
  gamma_lifetime_price: 599000,
  gamma_lifetime_promo_price: 399000,
};

export const TRIAL_DEFAULT_DAYS = 30;
export const GRACE_PERIOD_DAYS = 3;

export function isLifetimePromoAvailable(config: PlatformPricingConfig): boolean {
  return Boolean(config.lifetime_promo_active) && config.lifetime_promo_claimed < config.lifetime_promo_quota;
}

export function getRemainingPromoQuota(config: PlatformPricingConfig): number {
  return Math.max(0, config.lifetime_promo_quota - config.lifetime_promo_claimed);
}

export interface ResolvedCyclePrice {
  amount: number;
  normalAmount: number | null;
  isPromo: boolean;
  savingsPercent: number | null;
  stampLabel: string | null;
  periodLabelId: string;
  periodLabelEn: string;
  durationDays: number | null; // null means lifetime
}

export function resolveTierPrice(
  tier: PaidTier,
  cycle: Exclude<BillingCycle, 'free'>,
  config: PlatformPricingConfig = DEFAULT_PRICING_CONFIG
): ResolvedCyclePrice {
  const promoAvailable = isLifetimePromoAvailable(config);
  const monthly = tier === 'gen_beta' ? config.beta_monthly_price : config.gamma_monthly_price;
  const yearly = tier === 'gen_beta' ? config.beta_yearly_price : config.gamma_yearly_price;
  const lifetimeNormal = tier === 'gen_beta' ? config.beta_lifetime_price : config.gamma_lifetime_price;
  const lifetimePromo = tier === 'gen_beta' ? config.beta_lifetime_promo_price : config.gamma_lifetime_promo_price;

  if (cycle === 'monthly') {
    return {
      amount: monthly,
      normalAmount: null,
      isPromo: false,
      savingsPercent: null,
      stampLabel: null,
      periodLabelId: '/ bulan',
      periodLabelEn: '/ month',
      durationDays: 30,
    };
  }

  if (cycle === 'yearly') {
    const annualAtMonthly = monthly * 12;
    const pct = Math.round(((annualAtMonthly - yearly) / annualAtMonthly) * 100);
    return {
      amount: yearly,
      normalAmount: annualAtMonthly,
      isPromo: false,
      savingsPercent: pct,
      stampLabel: `Lebih hemat ${pct}%`,
      periodLabelId: '/ tahun',
      periodLabelEn: '/ year',
      durationDays: 365,
    };
  }

  // lifetime
  if (promoAvailable) {
    const pct = Math.round(((lifetimeNormal - lifetimePromo) / lifetimeNormal) * 100);
    return {
      amount: lifetimePromo,
      normalAmount: lifetimeNormal,
      isPromo: true,
      savingsPercent: pct,
      stampLabel: `Hemat ${pct}%`,
      periodLabelId: '/ sekali bayar',
      periodLabelEn: '/ one-time',
      durationDays: null,
    };
  }

  return {
    amount: lifetimeNormal,
    normalAmount: null,
    isPromo: false,
    savingsPercent: null,
    stampLabel: 'Sekali bayar',
    periodLabelId: '/ sekali bayar',
    periodLabelEn: '/ one-time',
    durationDays: null,
  };
}

/**
 * Pre-paid day stacking: extends from current expiry if still in the future,
 * otherwise starts from now. Returns ISO string or null for lifetime.
 */
export function computeStackedExpiryIso(
  currentExpiryIso: string | null | undefined,
  cycle: BillingCycle,
  customDays?: number,
  nowMs: number = Date.now()
): string | null {
  if (cycle === 'lifetime' || cycle === 'free') return null;
  const addDays =
    typeof customDays === 'number' && customDays > 0
      ? customDays
      : cycle === 'yearly'
        ? 365
        : 30;
  const baseMs = currentExpiryIso ? Math.max(nowMs, new Date(currentExpiryIso).getTime() || nowMs) : nowMs;
  return new Date(baseMs + addDays * 24 * 60 * 60 * 1000).toISOString();
}
