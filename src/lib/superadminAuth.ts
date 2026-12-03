import { NextRequest, NextResponse } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SuperadminVerificationResult {
  ok: true;
  userId: string;
  email: string | null;
  adminClient: SupabaseClient;
  userClient: SupabaseClient;
  hasServiceRoleKey: boolean;
}

export interface SuperadminVerificationFailure {
  ok: false;
  response: NextResponse;
}

/**
 * Strict server-side Superadmin-only guard (Epik 2, 4, 6).
 * Rejects unauthenticated, invalid-JWT, or non-superadmin callers with HTTP 403.
 */
export async function verifySuperadminRequest(
  req: NextRequest
): Promise<SuperadminVerificationResult | SuperadminVerificationFailure> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Konfigurasi Supabase server belum tersedia.' },
        { status: 500 }
      ),
    };
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: akses ini khusus Superadmin terautentikasi.' },
        { status: 403 }
      ),
    };
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await userClient.auth.getUser(token);
  if (userErr || !userData?.user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: token sesi tidak valid atau kedaluwarsa.' },
        { status: 403 }
      ),
    };
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey || anonKey, {
    global: serviceRoleKey ? undefined : { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: profile, error: profErr } = await adminClient
    .from('profiles')
    .select('id, role')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (profErr || !profile || profile.role !== 'superadmin') {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: hanya role superadmin yang diizinkan mengakses endpoint ini.' },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    userId: userData.user.id,
    email: userData.user.email ?? null,
    adminClient,
    userClient,
    hasServiceRoleKey: Boolean(serviceRoleKey),
  };
}
