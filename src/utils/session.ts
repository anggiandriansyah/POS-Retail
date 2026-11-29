/**
 * ALPHOS Single-Device Session Security Enforcer (Sprint 8 Official Module)
 * PT AlphaGen Ecosystem
 *
 * Mencegah login ganda pada akun kasir/owner yang sama di perangkat berbeda,
 * serta menangani auto-logout sesi tidak aktif (Inactivity Timeout 30 menit).
 */

import type { SupabaseClient } from '@supabase/supabase-js';

export interface SessionTokenPayload {
  userId: string;
  token: string;
  deviceId: string;
  deviceName?: string;
  issuedAt: number;
}

export interface SessionClaimResult {
  success: boolean;
  code?: string;
  error?: string;
  message?: string;
  activeDevice?: string;
}

const SESSION_STORAGE_KEY = 'alphos_device_session_token';

// Pesan kesalahan resmi yang telah disetujui Product Owner (Mas Gege)
export const ERROR_CONCURRENT_LOGIN =
  'Akun sedang aktif digunakan di perangkat lain. Silakan keluar dari perangkat tersebut terlebih dahulu atau hubungi Owner.';

export const ERROR_SESSION_EXPIRED =
  'Sesi Anda telah berakhir. Silakan login kembali.';

export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 menit
export const HEARTBEAT_INTERVAL_MS = 2 * 60 * 1000; // 2 menit

export function getLocalDeviceId(): string {
  if (typeof window === 'undefined') return 'server';
  let deviceId = localStorage.getItem('alphos_device_unique_id');
  if (!deviceId) {
    deviceId = 'dev_' + Math.random().toString(36).substring(2, 12) + '_' + Date.now().toString(36);
    localStorage.setItem('alphos_device_unique_id', deviceId);
  }
  return deviceId;
}

export function getDeviceName(): string {
  if (typeof window === 'undefined') return 'Server';
  const ua = window.navigator.userAgent;
  let os = 'Unknown OS';
  if (ua.includes('Win')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('iPhone')) os = 'iPhone (iOS)';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('Linux')) os = 'Linux';

  let browser = 'Browser';
  if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Chrome';
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
  else if (ua.includes('Edg')) browser = 'Edge';
  else if (ua.includes('Firefox')) browser = 'Firefox';

  return `${browser} on ${os}`;
}

export function registerLocalSession(userId: string): string {
  if (typeof window === 'undefined') return '';
  const token = 'tok_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now();
  const payload: SessionTokenPayload = {
    userId,
    token,
    deviceId: getLocalDeviceId(),
    deviceName: getDeviceName(),
    issuedAt: Date.now(),
  };
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
  return token;
}

export function getActiveSession(): SessionTokenPayload | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionTokenPayload;
  } catch {
    return null;
  }
}

export function clearActiveSession(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

/**
 * Klaim sesi perangkat secara terpusat di Supabase (Lintas Device/Browser)
 */
export async function claimRemoteDeviceSession(
  supabase: SupabaseClient | null,
  userId: string
): Promise<SessionClaimResult> {
  const deviceId = getLocalDeviceId();
  const deviceName = getDeviceName();
  const sessionToken = registerLocalSession(userId);

  if (!supabase) {
    return { success: true };
  }

  try {
    const { data, error } = await supabase.rpc('claim_device_session', {
      p_device_id: deviceId,
      p_device_name: deviceName,
      p_session_token: sessionToken,
    });

    if (error) {
      // Jika RPC belum dipasang di database (PGRST202 / function not found),
      // berikan fallback aman agar tidak membuat crash aplikasi
      if (
        error.code === 'PGRST202' ||
        error.message?.includes('claim_device_session') ||
        error.message?.includes('not found')
      ) {
        console.warn(
          '[SingleDeviceSecurity] claim_device_session RPC belum ada di database. Menjalankan fallback lokal.'
        );
        return { success: true };
      }
      console.error('[SingleDeviceSecurity] claim_device_session error:', error);
      return { success: true };
    }

    if (data && typeof data === 'object') {
      const res = data as {
        success?: boolean;
        code?: string;
        message?: string;
        active_device?: string;
      };
      if (res.success === false) {
        clearActiveSession();
        return {
          success: false,
          code: res.code || 'CONCURRENT_ACTIVE_SESSION',
          message: res.message || ERROR_CONCURRENT_LOGIN,
          activeDevice: res.active_device,
        };
      }
    }

    return { success: true };
  } catch (err) {
    console.error('[SingleDeviceSecurity] claimRemoteDeviceSession exception:', err);
    return { success: true };
  }
}

/**
 * Lepas sesi perangkat dari Supabase saat logout
 */
export async function releaseRemoteDeviceSession(
  supabase: SupabaseClient | null
): Promise<void> {
  const deviceId = getLocalDeviceId();
  clearActiveSession();

  if (!supabase) return;

  try {
    await supabase.rpc('release_device_session', {
      p_device_id: deviceId,
    });
  } catch (err) {
    console.warn('[SingleDeviceSecurity] release_device_session fallback:', err);
  }
}

/**
 * Kirim detak aktivitas (heartbeat) ke Supabase untuk menjaga sesi tetap aktif
 */
export async function heartbeatRemoteDeviceSession(
  supabase: SupabaseClient | null
): Promise<{ success: boolean; terminated?: boolean; message?: string }> {
  if (!supabase) return { success: true };
  const currentSession = getActiveSession();
  const deviceId = getLocalDeviceId();

  try {
    const { data, error } = await supabase.rpc('heartbeat_device_session', {
      p_device_id: deviceId,
      p_session_token: currentSession?.token || '',
    });

    if (error) {
      if (error.code === 'PGRST202') return { success: true };
      return { success: true };
    }

    if (data && typeof data === 'object') {
      const res = data as { success?: boolean; code?: string; message?: string };
      if (res.success === false && res.code === 'SESSION_TERMINATED') {
        clearActiveSession();
        return { success: false, terminated: true, message: res.message };
      }
    }

    return { success: true };
  } catch {
    return { success: true };
  }
}

/**
 * Pemantau aktivitas diam (Idle Inactivity Tracker) 30 menit
 * Jika tidak ada klik/ketik/sentuh selama 30 menit, panggil onTimeout()
 */
export function setupInactivityTracker(onTimeout: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  let timer: NodeJS.Timeout;

  function resetTimer() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      onTimeout();
    }, INACTIVITY_TIMEOUT_MS);
  }

  const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
  events.forEach((evt) => {
    window.addEventListener(evt, resetTimer, { passive: true });
  });

  // Jalankan timer awal
  resetTimer();

  // Return cleanup function
  return () => {
    clearTimeout(timer);
    events.forEach((evt) => {
      window.removeEventListener(evt, resetTimer);
    });
  };
}
