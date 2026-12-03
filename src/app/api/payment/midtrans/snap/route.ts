import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createSnapTransaction } from '../../../../../lib/midtrans';
import {
  DEFAULT_PRICING_CONFIG,
  resolveTierPrice,
  type PaidTier,
} from '../../../../../utils/subscriptionPricing';
import type { BillingCycle, PlatformPricingConfig } from '../../../../../types/pos';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      orderId,
      grossAmount,
      customerName,
      email,
      phone,
      itemDetails,
      finishUrl,
      packageTier,
      billingCycle,
    } = body as {
      orderId?: string;
      grossAmount?: number;
      customerName?: string;
      email?: string;
      phone?: string;
      itemDetails?: Array<{ id: string; price: number; quantity: number; name: string }>;
      finishUrl?: string;
      packageTier?: PaidTier;
      billingCycle?: Exclude<BillingCycle, 'free'>;
    };

    if (!orderId || !customerName || !email) {
      return NextResponse.json(
        { error: 'Parameter orderId, customerName, dan email wajib diisi.' },
        { status: 400 }
      );
    }

    let finalAmount = Number(grossAmount) || 0;
    let isPromoPrice = false;
    let finalItems = itemDetails;

    // Server-side price & 100-store promo quota enforcement (Epik 2)
    if (
      (packageTier === 'gen_beta' || packageTier === 'gen_gamma') &&
      (billingCycle === 'monthly' || billingCycle === 'yearly' || billingCycle === 'lifetime')
    ) {
      let config: PlatformPricingConfig = DEFAULT_PRICING_CONFIG;
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey =
        process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (supabaseUrl && supabaseKey) {
        const supabase = createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data } = await supabase
          .from('platform_pricing_config')
          .select('*')
          .eq('id', 1)
          .maybeSingle();
        if (data) {
          config = data as PlatformPricingConfig;
        }
      }

      const resolved = resolveTierPrice(packageTier, billingCycle, config);
      finalAmount = resolved.amount;
      isPromoPrice = resolved.isPromo;
      finalItems = [
        {
          id: `${packageTier}_${billingCycle}`,
          price: finalAmount,
          quantity: 1,
          name: `ALPHOS ${packageTier === 'gen_gamma' ? 'Gen Gamma' : 'Gen Beta'} (${billingCycle})`,
        },
      ];
    }

    if (!finalAmount || finalAmount <= 0) {
      return NextResponse.json(
        { error: 'Nominal transaksi grossAmount wajib lebih dari 0.' },
        { status: 400 }
      );
    }

    const result = await createSnapTransaction({
      orderId,
      grossAmount: finalAmount,
      customerName,
      email,
      phone,
      finishUrl,
      itemDetails: finalItems,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    return NextResponse.json({
      ...result,
      resolvedAmount: finalAmount,
      isPromoPrice,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
