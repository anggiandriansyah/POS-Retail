import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { DEFAULT_PRICING_CONFIG } from '../../../../utils/subscriptionPricing';

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !anonKey) {
      return NextResponse.json({ config: DEFAULT_PRICING_CONFIG });
    }

    const supabase = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data } = await supabase
      .from('platform_pricing_config')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    return NextResponse.json({
      config: data || DEFAULT_PRICING_CONFIG,
    });
  } catch {
    return NextResponse.json({ config: DEFAULT_PRICING_CONFIG });
  }
}
