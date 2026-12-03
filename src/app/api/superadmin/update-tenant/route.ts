import { NextRequest, NextResponse } from 'next/server';
import { verifySuperadminRequest } from '../../../../lib/superadminAuth';

/**
 * Epik 6: Superadmin-only tenant package & active duration editor.
 */
export async function POST(req: NextRequest) {
  const auth = await verifySuperadminRequest(req);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = (await req.json()) as {
      targetOwnerId?: string;
      tier?: string;
      status?: string;
      billingCycle?: string;
      expiresAt?: string | null;
      isActive?: boolean;
    };

    if (!body.targetOwnerId) {
      return NextResponse.json({ error: 'targetOwnerId wajib diisi.' }, { status: 400 });
    }

    const { data, error } = await auth.userClient.rpc('superadmin_update_tenant_subscription', {
      p_target_owner_id: body.targetOwnerId,
      p_tier: body.tier || 'gen_alpha',
      p_status: body.status || 'active',
      p_billing_cycle: body.billingCycle || 'monthly',
      p_expires_at: body.expiresAt ?? null,
      p_is_active: body.isActive ?? true,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    return NextResponse.json({ success: true, profile: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
