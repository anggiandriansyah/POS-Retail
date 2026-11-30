'use client';

import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  PackagePlus,
  Rocket,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';

interface OnboardingGuideProps {
  userId?: string;
  hasCustomStoreName: boolean;
  productsCount: number;
  hasOpenedPos: boolean;
  isEn?: boolean;
  onNavigate: (tabId: string) => void;
}

export default function OnboardingGuide({
  userId,
  hasCustomStoreName,
  productsCount,
  hasOpenedPos,
  isEn = false,
  onNavigate,
}: OnboardingGuideProps) {
  const storageKey = `alphos_onboarding_dismissed_${userId || 'default'}`;

  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const steps = [
    {
      id: 'settings',
      done: hasCustomStoreName,
      title: isEn ? '1. Complete Store Profile' : '1. Lengkapi Profil & Struk Toko',
      desc: isEn
        ? 'Set your store name, address, phone, and receipt disclaimer.'
        : 'Atur nama toko, alamat, nomor telepon, dan catatan kaki struk.',
      cta: isEn ? 'Open Settings' : 'Atur Toko',
      icon: Store,
    },
    {
      id: 'inventory',
      done: productsCount > 0,
      title: isEn ? '2. Add First Product' : '2. Tambah Produk Pertama',
      desc: isEn
        ? 'Register your first SKU or barcode to start selling.'
        : 'Masukkan produk & barcode pertama Anda ke katalog toko.',
      cta: isEn ? 'Add Product' : 'Tambah Produk',
      icon: PackagePlus,
    },
    {
      id: 'pos',
      done: hasOpenedPos,
      title: isEn ? '3. Try Cashier Terminal' : '3. Uji Coba Kasir Pertama',
      desc: isEn
        ? 'Open the POS cashier and process your first checkout.'
        : 'Buka layar kasir dan lakukan simulasi transaksi pertama.',
      cta: isEn ? 'Open Cashier' : 'Buka Kasir',
      icon: ShoppingBag,
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);

  function handleDismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(storageKey, 'true');
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  return (
    <section className="card onboarding-card" aria-label={isEn ? 'Store Setup Guide' : 'Panduan Awal Toko'}>
      <div className="onboarding-header">
        <div className="onboarding-title-wrap">
          <span className="onboarding-icon" aria-hidden="true">
            <Rocket size={18} />
          </span>
          <div>
            <h2 className="onboarding-title">
              {isEn ? 'Store Launch Checklist' : 'Panduan Cepat Memulai Toko'}
            </h2>
            <p className="muted-text onboarding-subtitle">
              {isEn
                ? `Setup progress: ${completedCount}/${steps.length} completed (${progressPercent}%)`
                : `Progres setup toko: ${completedCount}/${steps.length} selesai (${progressPercent}%)`}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={handleDismiss}
          aria-label={isEn ? 'Dismiss guide' : 'Tutup panduan'}
          title={isEn ? 'Dismiss guide' : 'Tutup panduan'}
        >
          <X size={16} />
        </button>
      </div>

      <div className="onboarding-progress-track" aria-hidden="true">
        <div className="onboarding-progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>

      <div className="onboarding-steps-grid">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.id} className={`onboarding-step-item ${step.done ? 'done' : ''}`}>
              <div className="onboarding-step-top">
                <span className="onboarding-step-badge" aria-hidden="true">
                  {step.done ? <CheckCircle2 size={16} /> : <Icon size={16} />}
                </span>
                <strong>{step.title}</strong>
              </div>
              <p className="muted-text onboarding-step-desc">{step.desc}</p>
              <button
                type="button"
                className={`btn btn-sm ${step.done ? 'btn-outline' : 'btn-primary'}`}
                onClick={() => onNavigate(step.id)}
              >
                <span>{step.done ? (isEn ? 'Review' : 'Lihat') : step.cta}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
