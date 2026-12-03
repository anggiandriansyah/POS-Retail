import { NextRequest, NextResponse } from 'next/server';
import {
  verifyMidtransSignature,
  getMidtransConfig,
  type MidtransNotificationPayload,
} from '../../../../../lib/midtrans';
import { sendSubscriptionApprovedEmail } from '../../../../../lib/email';
import { computeStackedExpiryIso } from '../../../../../utils/subscriptionPricing';
import type { BillingCycle } from '../../../../../types/pos';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json()) as MidtransNotificationPayload;
    const { serverKey } = getMidtransConfig();

    const isValid = verifyMidtransSignature(payload, serverKey);
    if (!isValid) {
      console.warn('[Midtrans Webhook] Signature mismatch / Invalid callback:', payload);
      return NextResponse.json({ error: 'Invalid Signature' }, { status: 403 });
    }

    const status = payload.transaction_status;
    const isPaid =
      status === 'settlement' || (status === 'capture' && payload.fraud_status === 'accept');

    console.log(`[Midtrans Webhook] Order #${payload.order_id} status: ${status} (Paid: ${isPaid})`);

    if (isPaid) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey =
        process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (supabaseUrl && supabaseKey) {
        const supabase = createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const nowIso = new Date().toISOString();

        // Update status pendaftaran langganan di Supabase
        await supabase
          .from('subscription_registrations')
          .update({
            status: 'APPROVED',
            is_verified: true,
            verified_at: nowIso,
            approved_at: nowIso,
            updated_at: nowIso,
          })
          .eq('verification_token', payload.order_id);

        const { data: sub } = await supabase
          .from('subscription_registrations')
          .select('email, store_name, full_name, package_tier, billing_cycle, referral_code')
          .eq('verification_token', payload.order_id)
          .maybeSingle();

        if (sub?.email) {
          const cycle = (sub.billing_cycle || 'monthly') as BillingCycle;
          const tier = sub.package_tier || 'gen_beta';
          let claimedPromo = false;

          // Atomically claim a 100-store Lifetime promo slot (Epik 2)
          if (cycle === 'lifetime') {
            const { data: claimed } = await supabase.rpc('claim_lifetime_promo_slot');
            claimedPromo = Boolean(claimed);
          }

          // Upgrade owner profile & stack remaining active days (Epik 3 & 5)
          const { data: ownerProfile } = await supabase
            .from('profiles')
            .select('id, subscription_expires_at, referred_by_code')
            .eq('email', sub.email)
            .maybeSingle();

          const nextExpiry = computeStackedExpiryIso(
            ownerProfile?.subscription_expires_at,
            cycle
          );

          if (ownerProfile?.id) {
            await supabase
              .from('profiles')
              .update({
                subscription_tier: tier,
                subscription_status: 'active',
                billing_cycle: cycle,
                subscription_expires_at: nextExpiry,
                updated_at: nowIso,
              })
              .eq('id', ownerProfile.id);

            // Award +30 days bonus to referrer store on first paid settlement (Epik 8)
            const refCode = sub.referral_code || ownerProfile.referred_by_code;
            if (refCode) {
              await supabase.rpc('award_referral_bonus', {
                p_referred_owner_id: ownerProfile.id,
                p_referral_code: refCode,
              });
            }
          }

          // Record official paid subscription invoice (Epik 7)
          const grossAmt = Math.round(Number(payload.gross_amount) || 0);
          await supabase.from('subscription_invoices').upsert(
            {
              owner_id: ownerProfile?.id || null,
              invoice_no: `SUB-${payload.order_id}`,
              store_name: sub.store_name || 'Toko ALPHOS',
              owner_email: sub.email,
              package_tier: tier,
              billing_cycle: cycle,
              amount: grossAmt,
              is_promo_price: claimedPromo,
              midtrans_order_id: payload.order_id,
              period_start: nowIso,
              period_end: nextExpiry,
              paid_at: nowIso,
            },
            { onConflict: 'invoice_no' }
          );

          // Kirim invoice email via Resend jika email aktif
          const isProd =
            process.env.NODE_ENV === 'production' &&
            process.env.NEXT_PUBLIC_APP_ENV !== 'development';
          const isEmailEnabled = !isProd || process.env.ENABLE_TRANSACTIONAL_EMAIL === 'true';

          if (isEmailEnabled) {
            await sendSubscriptionApprovedEmail(
              sub.email,
              sub.full_name || 'Owner Toko',
              sub.store_name || 'Toko ALPHOS',
              payload.order_id
            );
          }
        }
      }
    }

    return NextResponse.json(
      { status: 'OK', message: 'Notification handled successfully' },
      { status: 200 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[Midtrans Callback Error]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
