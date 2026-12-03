import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  DEFAULT_PRICING_CONFIG,
  computeStackedExpiryIso,
  isLifetimePromoAvailable,
  resolveTierPrice,
} from '../src/utils/subscriptionPricing.ts';
import {
  canUseFeature,
  evaluateSubscriptionLifecycle,
  resolveEffectiveTier,
} from '../src/utils/packageGate.ts';
import { evaluatePriceShield } from '../src/utils/priceShield.ts';

describe('Sprint 13 Epik 1-2: 3-Cycle Pricing & 100-Store Promo Quota Engine', () => {
  it('returns promo lifetime prices when switch is ON and claimed < 100', () => {
    const cfg = { ...DEFAULT_PRICING_CONFIG, lifetime_promo_active: true, lifetime_promo_claimed: 99 };
    assert.equal(isLifetimePromoAvailable(cfg), true);
    const beta = resolveTierPrice('gen_beta', 'lifetime', cfg);
    const gamma = resolveTierPrice('gen_gamma', 'lifetime', cfg);
    assert.equal(beta.amount, 249000);
    assert.equal(beta.normalAmount, 399000);
    assert.equal(beta.isPromo, true);
    assert.equal(gamma.amount, 399000);
    assert.equal(gamma.normalAmount, 599000);
    assert.equal(gamma.isPromo, true);
  });

  it('auto-reverts lifetime prices to regular rates when claimed >= 100 or switch is OFF', () => {
    const fullQuota = { ...DEFAULT_PRICING_CONFIG, lifetime_promo_active: true, lifetime_promo_claimed: 100 };
    assert.equal(isLifetimePromoAvailable(fullQuota), false);
    assert.equal(resolveTierPrice('gen_beta', 'lifetime', fullQuota).amount, 399000);
    assert.equal(resolveTierPrice('gen_gamma', 'lifetime', fullQuota).amount, 599000);

    const switchedOff = { ...DEFAULT_PRICING_CONFIG, lifetime_promo_active: false, lifetime_promo_claimed: 10 };
    assert.equal(isLifetimePromoAvailable(switchedOff), false);
    assert.equal(resolveTierPrice('gen_beta', 'lifetime', switchedOff).amount, 399000);
    assert.equal(resolveTierPrice('gen_gamma', 'lifetime', switchedOff).amount, 599000);
  });

  it('stacks remaining days when renewing early (pre-paid stacking)', () => {
    const now = Date.UTC(2026, 11, 1, 0, 0, 0);
    const existingExpiry = new Date(now + 5 * 24 * 60 * 60 * 1000).toISOString();
    const stacked = computeStackedExpiryIso(existingExpiry, 'monthly', undefined, now);
    assert.ok(stacked);
    const diffDays = Math.round((new Date(stacked).getTime() - now) / (24 * 60 * 60 * 1000));
    assert.equal(diffDays, 35);
  });
});

describe('Sprint 13 Epik 3: Reverse Trial 30d, Grace Period H+3 & Safe Soft-Downgrade', () => {
  it('grants Gen Gamma during active trial and safely downgrades to Gen Alpha after expiry', () => {
    const now = Date.UTC(2026, 11, 15, 0, 0, 0);
    const activeTrial = {
      id: 'u1',
      full_name: 'Owner Trial',
      role: 'owner',
      subscription_tier: 'gen_gamma',
      subscription_status: 'trial',
      trial_ends_at: new Date(now + 10 * 24 * 60 * 60 * 1000).toISOString(),
    };
    assert.equal(resolveEffectiveTier(activeTrial, now), 'gen_gamma');
    assert.equal(canUseFeature(activeTrial, 'pocket_scanner', now), true);

    const expiredTrial = {
      ...activeTrial,
      trial_ends_at: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
    };
    const info = evaluateSubscriptionLifecycle(expiredTrial, now);
    assert.equal(info.effectiveTier, 'gen_alpha');
    assert.equal(info.isDowngradedToAlpha, true);
    assert.equal(canUseFeature(expiredTrial, 'pocket_scanner', now), false);
  });

  it('honors H+3 grace period for paid subscriptions before downgrading to Gen Alpha', () => {
    const now = Date.UTC(2026, 11, 15, 0, 0, 0);
    const inGrace = {
      id: 'u2',
      full_name: 'Owner Grace',
      role: 'owner',
      subscription_tier: 'gen_beta',
      subscription_status: 'active',
      billing_cycle: 'monthly',
      subscription_expires_at: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
    };
    const graceInfo = evaluateSubscriptionLifecycle(inGrace, now);
    assert.equal(graceInfo.state, 'grace');
    assert.equal(graceInfo.effectiveTier, 'gen_beta');

    const pastGrace = {
      ...inGrace,
      subscription_expires_at: new Date(now - 4 * 24 * 60 * 60 * 1000).toISOString(),
    };
    const pastInfo = evaluateSubscriptionLifecycle(pastGrace, now);
    assert.equal(pastInfo.effectiveTier, 'gen_alpha');
    assert.equal(pastInfo.isDowngradedToAlpha, true);
  });
});

describe('Sprint 13 Epik 4: Strict Superadmin-Only Access Enforcement', () => {
  it('enforces server-side superadmin role verification returning HTTP 403', () => {
    const authSrc = fs.readFileSync(path.resolve('src/lib/superadminAuth.ts'), 'utf8');
    assert.ok(authSrc.includes("profile.role !== 'superadmin'"));
    assert.ok(authSrc.includes('status: 403'));

    const routeSrc = fs.readFileSync(
      path.resolve('src/app/api/superadmin/create-owner/route.ts'),
      'utf8'
    );
    assert.ok(routeSrc.includes('verifySuperadminRequest'));

    const modalSrc = fs.readFileSync(
      path.resolve('src/components/SuperadminCreateOwnerModal.tsx'),
      'utf8'
    );
    assert.ok(modalSrc.includes("currentProfile.role !== 'superadmin'"));
  });
});

describe('Sprint 13 Epik 10: ALPHOS PriceShield Margin & Rupiah Rounding', () => {
  it('detects margin erosion and rounds suggested price up to Rp 500 or Rp 1.000', () => {
    const res500 = evaluatePriceShield(12800, 14000, 15, 500);
    assert.equal(res500.isEroded, true);
    assert.equal(res500.suggestedPrice, 15500);
    assert.ok(res500.newMarginPercent >= 15);

    const res1000 = evaluatePriceShield(12800, 14000, 15, 1000);
    assert.equal(res1000.suggestedPrice, 16000);

    const safe = evaluatePriceShield(10000, 15000, 15, 500);
    assert.equal(safe.isEroded, false);
  });
});
