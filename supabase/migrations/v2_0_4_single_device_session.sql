-- Migration v2.0.4: Single Device Session Policy & Inactivity Tracking (Sprint 8 Epik 4)
-- PT AlphaGen Ecosystem • ALPHOS Smart Retail OS
-- Enforces strictly ONE active device per account across all physical devices/browsers.

-- 1. Tambah kolom pelacak sesi perangkat pada tabel profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS active_device_id TEXT,
ADD COLUMN IF NOT EXISTS active_device_name TEXT,
ADD COLUMN IF NOT EXISTS active_session_token TEXT,
ADD COLUMN IF NOT EXISTS last_heartbeat_at TIMESTAMPTZ DEFAULT NOW();

-- 2. Indeks performa untuk pengecekan cepat saat proses login & heartbeat
CREATE INDEX IF NOT EXISTS idx_profiles_active_session 
ON public.profiles (id, active_device_id);

CREATE INDEX IF NOT EXISTS idx_profiles_last_heartbeat
ON public.profiles (last_heartbeat_at);

-- 3. RPC: Klaim sesi perangkat saat login (atomic & security definer)
CREATE OR REPLACE FUNCTION public.claim_device_session(
  p_device_id TEXT,
  p_device_name TEXT,
  p_session_token TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_current_device TEXT;
  v_current_name TEXT;
  v_last_heartbeat TIMESTAMPTZ;
  v_heartbeat_timeout INTERVAL := INTERVAL '30 minutes';
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED', 'message', 'Pengguna belum terautentikasi.');
  END IF;

  -- Kunci baris profil untuk menghindari race condition login paralel
  SELECT active_device_id, active_device_name, last_heartbeat_at
  INTO v_current_device, v_current_name, v_last_heartbeat
  FROM public.profiles
  WHERE id = v_user_id
  FOR UPDATE;

  -- Cek apakah ada sesi aktif di perangkat LAIN yang masih valid (< 30 menit)
  IF v_current_device IS NOT NULL 
     AND v_current_device != p_device_id 
     AND v_last_heartbeat IS NOT NULL 
     AND (now() - v_last_heartbeat) < v_heartbeat_timeout THEN
    
    RETURN jsonb_build_object(
      'success', false,
      'code', 'CONCURRENT_ACTIVE_SESSION',
      'active_device', coalesce(v_current_name, 'Perangkat Lain'),
      'last_seen', v_last_heartbeat,
      'message', 'Akun sedang aktif digunakan di perangkat lain. Silakan keluar dari perangkat tersebut terlebih dahulu atau hubungi Owner.'
    );
  END IF;

  -- Jika perangkat sama ATAU sesi sebelumnya sudah kedaluwarsa (> 30 menit), izinkan klaim
  UPDATE public.profiles
  SET 
    active_device_id = p_device_id,
    active_device_name = p_device_name,
    active_session_token = p_session_token,
    last_heartbeat_at = now(),
    updated_at = now()
  WHERE id = v_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'device_id', p_device_id,
    'claimed_at', now()
  );
END;
$$;

-- 4. RPC: Lepas sesi perangkat saat logout normal
CREATE OR REPLACE FUNCTION public.release_device_session(
  p_device_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED');
  END IF;

  UPDATE public.profiles
  SET 
    active_device_id = NULL,
    active_device_name = NULL,
    active_session_token = NULL,
    last_heartbeat_at = NULL,
    updated_at = now()
  WHERE id = v_user_id
    AND (p_device_id IS NULL OR active_device_id = p_device_id);

  RETURN jsonb_build_object('success', true);
END;
$$;

-- 5. RPC: Heartbeat berkala (memperbarui timestamp aktivitas perangkat aktif)
CREATE OR REPLACE FUNCTION public.heartbeat_device_session(
  p_device_id TEXT,
  p_session_token TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_current_device TEXT;
  v_current_token TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED');
  END IF;

  SELECT active_device_id, active_session_token
  INTO v_current_device, v_current_token
  FROM public.profiles
  WHERE id = v_user_id;

  -- Jika sesi telah diambil alih atau dilepas oleh perangkat lain
  IF v_current_device IS NULL OR v_current_device != p_device_id OR (p_session_token IS NOT NULL AND v_current_token != p_session_token) THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'SESSION_TERMINATED',
      'message', 'Sesi perangkat Anda telah dihentikan karena akun masuk dari perangkat lain atau telah keluar.'
    );
  END IF;

  UPDATE public.profiles
  SET last_heartbeat_at = now()
  WHERE id = v_user_id;

  RETURN jsonb_build_object('success', true, 'heartbeat_at', now());
END;
$$;

-- 6. RPC: Owner / Superadmin me-reset sesi staf yang tertinggal di perangkat lain
CREATE OR REPLACE FUNCTION public.owner_reset_device_session(
  p_target_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_operator_id UUID := auth.uid();
  v_operator_role TEXT;
  v_target_owner_id UUID;
BEGIN
  IF v_operator_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED');
  END IF;

  SELECT role INTO v_operator_role FROM public.profiles WHERE id = v_operator_id;
  SELECT owner_id INTO v_target_owner_id FROM public.profiles WHERE id = p_target_user_id;

  -- Hanya superadmin atau owner pemilik kasir yang boleh me-reset sesi
  IF v_operator_role = 'superadmin' OR (v_operator_role = 'owner' AND v_target_owner_id = v_operator_id) THEN
    UPDATE public.profiles
    SET 
      active_device_id = NULL,
      active_device_name = NULL,
      active_session_token = NULL,
      last_heartbeat_at = NULL,
      updated_at = now()
    WHERE id = p_target_user_id;

    RETURN jsonb_build_object('success', true, 'reset_user_id', p_target_user_id);
  ELSE
    RETURN jsonb_build_object('success', false, 'error', 'FORBIDDEN', 'message', 'Hanya Owner atau Superadmin yang dapat me-reset sesi akun ini.');
  END IF;
END;
$$;

-- 7. Grant eksekusi fungsi RPC ke authenticated
GRANT EXECUTE ON FUNCTION public.claim_device_session(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.release_device_session(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.heartbeat_device_session(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_reset_device_session(UUID) TO authenticated;
