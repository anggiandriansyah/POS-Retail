import type { SupabaseClient } from '@supabase/supabase-js';

export const CFD_CHANNEL_NAME = 'alphos_cfd_v1';

export interface CustomerDisplayItem {
  name: string;
  qty: number;
  price: number;
  subtotal: number;
}

export interface CustomerDisplayPayload {
  mode: 'idle' | 'cart' | 'qris' | 'paid';
  storeName: string;
  items: CustomerDisplayItem[];
  subtotal: number;
  discount: number;
  total: number;
  memberName?: string | null;
  qrisUrl?: string | null;
  changeAmount?: number;
  promos?: Array<{ name: string; code?: string | null }>;
  updatedAt: number;
}

export function getSmartCashDenominations(totalAmount: number): number[] {
  const total = Math.max(0, Math.round(totalAmount));
  if (total <= 0) return [];
  const candidates = new Set<number>([total]);

  const roundUp = (step: number) => Math.ceil(total / step) * step;
  const steps = [5000, 10000, 20000, 50000, 100000, 200000];
  for (const s of steps) {
    const val = roundUp(s);
    if (val > total) candidates.add(val);
    if (candidates.size >= 4) break;
  }

  return Array.from(candidates)
    .sort((a, b) => a - b)
    .slice(0, 4);
}

export function publishCustomerDisplayLocal(payload: CustomerDisplayPayload): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(CFD_CHANNEL_NAME);
    ch.postMessage(payload);
    ch.close();
  } catch {
    // Ignore BroadcastChannel errors in restricted browsers
  }
}

export async function publishCustomerDisplayWireless(
  supabase: SupabaseClient | null | undefined,
  pairingCode: string,
  payload: CustomerDisplayPayload
): Promise<void> {
  if (!supabase || !pairingCode.trim()) return;
  try {
    const channel = supabase.channel(`cfd:${pairingCode.trim().toUpperCase()}`);
    await channel.send({
      type: 'broadcast',
      event: 'cfd_update',
      payload,
    });
  } catch {
    // Non-blocking wireless broadcast
  }
}
