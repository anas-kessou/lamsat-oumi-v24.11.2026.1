import { useEffect, useState } from 'react';
import { ZelligeCorners, ZelligePatternBg } from './ZelligeDecor';

const SPLASH_SESSION_KEY = 'lamsat_oumi_splash_seen_v1';

function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    nav.standalone === true
  );
}

export function SplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>(() => {
    if (typeof window === 'undefined') return 'done';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'done';
    }
    try {
      if (sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') {
        return 'done';
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
    return 'visible';
  });

  useEffect(() => {
    if (phase === 'done') return;

    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }

    const standalone = isStandaloneDisplayMode();
    const holdMs = standalone ? 920 : 340;
    const exitMs = 320;

    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, holdMs);

    const removeTimer = window.setTimeout(() => {
      setPhase('done');
    }, holdMs + exitMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (phase === 'done') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F3E9D8] overflow-hidden select-none ${
        phase === 'fading' ? 'splash-fade-exit pointer-events-none' : ''
      }`}
    >
      <ZelligePatternBg variant="ivory" />
      <ZelligeCorners variant="ivory" size="lg" />

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {/* Subtle Moroccan gold halo & Zellige filigree ring */}
        <div className="relative flex items-center justify-center">
          <div
            className="splash-glow-enter absolute -inset-6 rounded-full bg-radial from-[#E8C885]/55 via-[#B88A3D]/20 to-transparent blur-md pointer-events-none"
          />
          <div
            className="splash-glow-enter absolute -inset-3 rounded-full border border-[#B88A3D]/45 pointer-events-none"
          />

          <div className="splash-logo-enter relative w-28 h-28 sm:w-32 sm:h-32 rounded-full p-1 bg-gradient-to-br from-[#E8C885] via-[#B88A3D] to-[#70452F] shadow-xl">
            <img
              src="/icons/logo-256.webp"
              alt=""
              width={128}
              height={128}
              decoding="async"
              fetchPriority="high"
              className="w-full h-full rounded-full object-cover bg-[#FAF4E9]"
            />
          </div>
        </div>

        <div className="splash-title-enter mt-5 space-y-1">
          <p className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#70452F]">
            Lamsat Oumi
          </p>
          <p
            dir="rtl"
            lang="ar"
            className="text-base sm:text-lg font-semibold text-[#B88A3D]"
          >
            لمسة أمي
          </p>
        </div>
      </div>
    </div>
  );
}
