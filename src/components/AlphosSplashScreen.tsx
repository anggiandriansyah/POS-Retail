'use client';

import { useEffect, useState } from 'react';

const ALPHOS_A_PATH =
  'M 44 19 C 31 15, 14 25, 14 37 C 14 48, 25 52, 34 45 L 39 52 L 53 19';
const SESSION_KEY = 'alphos_splash_v110_seen';

export default function AlphosSplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'hidden'>('visible');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const alreadySeen = window.sessionStorage.getItem(SESSION_KEY) === '1';
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (alreadySeen) {
      const immediate = window.setTimeout(() => setPhase('hidden'), 0);
      return () => window.clearTimeout(immediate);
    }

    window.sessionStorage.setItem(SESSION_KEY, '1');

    const exitDelay = prefersReduced ? 300 : 1160;
    const hideDelay = prefersReduced ? 450 : 1520;

    const exitTimer = window.setTimeout(() => setPhase('exiting'), exitDelay);
    const hideTimer = window.setTimeout(() => setPhase('hidden'), hideDelay);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === 'hidden') return null;

  return (
    <div
      className={`alphos-splash-overlay ${phase === 'exiting' ? 'is-exiting' : ''}`}
      role="status"
      aria-label="Memuat ALPHOS"
    >
      <div className="alphos-splash-stage">
        <svg
          className="alphos-splash-frame"
          viewBox="0 0 104 104"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M 8 24 V 12 A 4 4 0 0 1 12 8 H 24"
            stroke="var(--primary)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 80 8 H 92 A 4 4 0 0 1 96 12 V 24"
            stroke="var(--primary)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 96 80 V 92 A 4 4 0 0 1 92 96 H 80"
            stroke="var(--primary)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 24 96 H 12 A 4 4 0 0 1 8 92 V 80"
            stroke="var(--primary)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>

        <div className="alphos-splash-laser" aria-hidden="true" />

        <svg
          className="alphos-splash-mark"
          viewBox="0 0 68 68"
          fill="none"
          aria-hidden="true"
        >
          <path
            className="alphos-splash-stroke"
            d={ALPHOS_A_PATH}
            stroke="var(--primary)"
            strokeWidth="5.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
