import { NextRequest, NextResponse } from 'next/server';
import { verifySuperadminRequest } from '../../../../lib/superadminAuth';
import { computeStackedExpiryIso, resolveTierPrice } from '../../../../utils/subscriptionPricing';
import type { BillingCycle } from '../../../../types/pos';

interface CreateOwnerBody {
  storeName?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  username?: string;
  password?: string;
  packageTier?: 'gen_alpha' | 'gen_beta' | 'gen_gamma';
  durationMode?: 'trial_custom' | 'monthly' | 'yearly' | 'custom_date' | 'lifetime';
  trialDays?: number;
  customExpiresAt?: string;
}

/**
 * Epik 4: Create Owner account directly from B2B Superadmin Hub.
 * STRICT SECURITY: Rejects any unauthenticated or non-superadmin caller with HTTP 403.
 */
export async function POST(req: NextRequest) {
  const auth = await verifySuperadminRequest(req);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = (await req.json()) as CreateOwnerBody;
    const storeName = (body.storeName || '').trim();
    const fullName = (body.fullName || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const phone = (body.phone || '').trim();
    const username = (body.username || '').trim().toLowerCase();
    const password = body.password || '';
    const packageTier = body.packageTier || 'gen_gamma';
    const durationMode = body.durationMode || 'trial_custom';

    if (!storeName || !fullName || !email || !phone || !username || !password) {
      return NextResponse.json(
        { error: 'Nama toko, nama lengkap, email, no. telepon, username, dan password wajib diisi.' },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      return NextResponse.json(
        { error: 'Username harus 3-32 karakter huruf kecil, angka, titik, underscore, atau tanda hubung.' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password awal minimal 8 karakter.' },
        { status: 400 }
      );
    }

    if (!['gen_alpha', 'gen_beta', 'gen_gamma'].includes(packageTier)) {
      return NextResponse.json({ error: 'Pilihan paket tidak valid.' }, { status: 400 });
    }

    let subscriptionStatus: 'trial' | 'active' | 'free' = 'active';
    let billingCycle: BillingCycle = 'monthly';
    let trialEndsAt: string | null = null;
    let subscriptionExpiresAt: string | null = null;

    if (packageTier === 'gen_alpha') {
      subscriptionStatus = 'free';
      billingCycle = 'free';
    } else if (durationMode === 'lifetime') {
      subscriptionStatus = 'active';
      billingCycle = 'lifetime';
    } else if (durationMode === 'trial_custom') {
      const days = Math.min(365, Math.max(1, Number(body.trialDays) || 30));
      subscriptionStatus = 'trial';
      billingCycle = 'free';
      trialEndsAt = computeStackedExpiryIso(null, 'monthly', days);
    } else if (durationMode === 'custom_date' && body.customExpiresAt) {
      const parsed = new Date(body.customExpiresAt);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: 'Tanggal berakhir custom tidak valid.' }, { status: 400 });
      }
      subscriptionStatus = 'active';
      billingCycle = 'monthly';
      subscriptionExpiresAt = parsed.toISOString();
    } else {
      subscriptionStatus = 'active';
      billingCycle = durationMode === 'yearly' ? 'yearly' : 'monthly';
      subscriptionExpiresAt = computeStackedExpiryIso(null, billingCycle);
    }

    let createdUserId: string | null = null;

    if (auth.hasServiceRoleKey) {
      const { data: created, error: createErr } = await auth.adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          username,
          role: 'owner',
          store_name: storeName,
          phone,
        },
      });

      if (createErr || !created?.user) {
        return NextResponse.json(
          { error: createErr?.message || 'Gagal membuat user di Supabase Auth.' },
          { status: 400 }
        );
      }
      createdUserId = created.user.id;
    } else {
      const { data: signedUp, error: signUpErr } = await auth.adminClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            username,
            role: 'owner',
            store_name: storeName,
            phone,
          },
        },
      });
      if (signUpErr || !signedUp?.user) {
        return NextResponse.json(
          { error: signUpErr?.message || 'Gagal mendaftarkan user baru di Supabase Auth.' },
          { status: 400 }
        );
      }
      createdUserId = signedUp.user.id;
    }

    const referralCode = `REF-${createdUserId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;

    const { error: profileErr } = await auth.adminClient.from('profiles').upsert(
      {
        id: createdUserId,
        full_name: fullName,
        username,
        email,
        phone,
        store_name: storeName,
        role: 'owner',
        created_by: auth.userId,
        is_active: true,
        subscription_tier: packageTier,
        subscription_status: subscriptionStatus,
        billing_cycle: billingCycle,
        trial_ends_at: trialEndsAt,
        subscription_expires_at: subscriptionExpiresAt,
        referral_code: referralCode,
        terms_accepted: true,
        terms_version: 'v1.12.0-superadmin-provisioned',
        terms_accepted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (profileErr) {
      return NextResponse.json(
        { error: `User Auth dibuat, namun gagal menyimpan profil: ${profileErr.message}` },
        { status: 500 }
      );
    }

    // Record subscription invoice if provisioned as paid active tier
    if (packageTier !== 'gen_alpha' && subscriptionStatus === 'active') {
      const resolved = resolveTierPrice(
        packageTier,
        billingCycle === 'free' ? 'monthly' : billingCycle
      );
      const invoiceNo = `SUB-${Date.now()}-${createdUserId.slice(0, 4).toUpperCase()}`;
      await auth.adminClient.from('subscription_invoices').insert({
        owner_id: createdUserId,
        invoice_no: invoiceNo,
        store_name: storeName,
        owner_email: email,
        package_tier: packageTier,
        billing_cycle: billingCycle,
        amount: resolved.amount,
        is_promo_price: resolved.isPromo,
        period_start: new Date().toISOString(),
        period_end: subscriptionExpiresAt,
        paid_at: new Date().toISOString(),
      });
    }

    return NextResponse.json(
      {
        success: true,
        owner: {
          id: createdUserId,
          store_name: storeName,
          full_name: fullName,
          email,
          phone,
          username,
          subscription_tier: packageTier,
          subscription_status: subscriptionStatus,
          billing_cycle: billingCycle,
          trial_ends_at: trialEndsAt,
          subscription_expires_at: subscriptionExpiresAt,
          referral_code: referralCode,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
