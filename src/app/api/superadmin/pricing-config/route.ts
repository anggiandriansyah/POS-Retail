import { NextRequest, NextResponse } from 'next/server';
import { verifySuperadminRequest } from '../../../../lib/superadminAuth';

/**
 * Epik 2: Superadmin-only toggle for 100-store Lifetime Promo switch & quota.
 */
export async function POST(req: NextRequest) {
  const auth = await verifySuperadminRequest(req);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = (await req.json()) as {
      lifetime_promo_active?: boolean;
      lifetime_promo_quota?: number;
    };

    const promoActive = Boolean(body.lifetime_promo_active);
    const quota = Math.max(1, Number(body.lifetime_promo_quota) || 100);

    const { data, error } = await auth.userClient.rpc('superadmin_update_pricing_config', {
      p_lifetime_promo_active: promoActive,
      p_lifetime_promo_quota: quota,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    return NextResponse.json({ success: true, config: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
