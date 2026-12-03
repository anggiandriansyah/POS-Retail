'use client';

import type { Profile } from '../types/pos';
import { evaluateSubscriptionLifecycle } from '../utils/packageGate';
import { AlertTriangle, Clock } from 'lucide-react';

interface SubscriptionBannerProps {
  profile: Profile | null;
  onOpenBilling: () => void;
}

export default function SubscriptionBanner({ profile, onOpenBilling }: SubscriptionBannerProps) {
  const lifecycle = evaluateSubscriptionLifecycle(profile);
  if (
    !profile ||
    profile.role !== 'owner' ||
    (!lifecycle.shouldRemindRenewal && !lifecycle.isDowngradedToAlpha)
  ) {
    return null;
  }

  const isUrgent = lifecycle.state === 'grace' || lifecycle.isDowngradedToAlpha || (lifecycle.daysRemaining ?? 99) <= 3;

  let text = '';
  if (lifecycle.state === 'grace') {
    text = `Masa aktif langganan telah jatuh tempo. Anda berada di masa tenggang H+3 (tersisa ${lifecycle.graceDaysRemaining ?? 1} hari) sebelum beralih aman ke paket gratis Gen Alpha.`;
  } else if (lifecycle.isDowngradedToAlpha) {
    text = 'Masa uji coba atau langganan berakhir. Akun otomatis beralih aman ke Gen Alpha (kasir tetap berjalan dan data lama tetap tersimpan).';
  } else if (lifecycle.state === 'trial') {
    text = `Masa uji coba Gen Gamma tersisa ${lifecycle.daysRemaining} hari. Perpanjang lebih awal agar sisa hari terakumulasi otomatis.`;
  } else {
    text = `Masa aktif paket ${lifecycle.effectiveTier.toUpperCase()} tersisa ${lifecycle.daysRemaining} hari. Perpanjang sekarang via QRIS agar fitur tetap aktif.`;
  }

  return (
    <div
      className={`sub-reminder-banner${isUrgent ? ' is-urgent' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="sub-reminder-text">
        {isUrgent ? <AlertTriangle size={16} aria-hidden="true" /> : <Clock size={16} aria-hidden="true" />}
        <span>{text}</span>
      </div>
      <button type="button" className="btn btn-primary sub-reminder-btn" onClick={onOpenBilling}>
        Kelola Langganan
      </button>
    </div>
  );
}
