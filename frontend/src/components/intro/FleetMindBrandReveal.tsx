import React from 'react';
import { ArrowRight } from 'lucide-react';
import { easeOutCubic, rangeProgress } from './introData';

interface FleetMindBrandRevealProps {
  t: number;
  onStart?: () => void;
}

/**
 * Scene 06 & 07 Climax:
 * Reveals "Don't wanna get wrecked?" out of the hazard-backlit smoke,
 * followed by the 3D emerging FLEETMIND AI emblem/wordmark, tagline,
 * and a crisp "Get started" CTA.
 */
export const FleetMindBrandReveal: React.FC<FleetMindBrandRevealProps> = ({ t, onStart }) => {
  if (t < 21.6) return null;

  const coreP = easeOutCubic(rangeProgress(t, 21.8, 23.2));
  const hookP = easeOutCubic(rangeProgress(t, 22.0, 23.4));
  const brandP = easeOutCubic(rangeProgress(t, 22.7, 26.2));
  const tag1P = easeOutCubic(rangeProgress(t, 26.6, 27.6));
  const tag2P = easeOutCubic(rangeProgress(t, 27.3, 28.4));
  const outFade = 1 - rangeProgress(t, 30.2, 31.8);

  const scale = 0.08 + brandP * 0.92;
  const tz = -780 + brandP * 780;
  const blur = (1 - brandP) * 14;
  const brandOpacity = Math.min(1, brandP * 1.4) * outFade;

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col items-center justify-center px-6 text-center pointer-events-none"
      style={{ perspective: '1000px', opacity: outFade }}
    >
      {/* Central blue-white spark flare */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: `${70 + coreP * 520}px`,
          height: `${70 + coreP * 520}px`,
          background:
            'radial-gradient(circle, rgba(248,250,252,0.9) 0%, rgba(59,130,246,0.38) 26%, rgba(16,185,129,0.20) 48%, rgba(8,11,18,0) 72%)',
          opacity: coreP * (1 - brandP * 0.65),
          filter: 'blur(8px)',
        }}
      />

      {/* Emotional Hook line */}
      <p
        style={{
          opacity: hookP * outFade,
          transform: `translateY(${(1 - hookP) * 18}px)`,
        }}
        className="text-sm sm:text-lg md:text-xl font-bold tracking-[0.16em] text-amber-300 mb-4 drop-shadow-[0_0_16px_rgba(245,158,11,0.5)]"
      >
        Don’t wanna get wrecked?
      </p>

      {/* 3D Emerging Brand Emblem + Wordmark */}
      <div
        style={{
          transform: `translateZ(${tz}px) scale(${scale})`,
          filter: `blur(${blur}px)`,
          opacity: brandOpacity,
          transformStyle: 'preserve-3d',
        }}
        className="relative flex flex-col items-center gap-4"
      >
        <div className="relative w-16 h-16 sm:w-20 sm:h-20">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-400/35 to-blue-500/35 blur-xl" />
          <svg viewBox="0 0 80 80" className="relative w-full h-full drop-shadow-[0_0_24px_rgba(16,185,129,0.65)]">
            <rect x="6" y="6" width="68" height="68" rx="18" fill="#0a1222" stroke="url(#fm-emblem-grad)" strokeWidth="2.5" />
            <defs>
              <linearGradient id="fm-emblem-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#3B82F6" />
              </linearGradient>
            </defs>
            <path d="M 22 54 L 32 26 L 46 42 L 58 24" fill="none" stroke="url(#fm-emblem-grad)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="22" cy="54" r="5" fill="#10B981" />
            <circle cx="32" cy="26" r="5" fill="#F8FAFC" />
            <circle cx="46" cy="42" r="5" fill="#3B82F6" />
            <circle cx="58" cy="24" r="5" fill="#10B981" />
          </svg>
        </div>

        <h1
          className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-[0.14em] text-[#F8FAFC] leading-none"
          style={{ textShadow: '0 0 36px rgba(59,130,246,0.45), 0 0 72px rgba(16,185,129,0.3)' }}
        >
          FLEET<span className="text-emerald-400">MIND</span>{' '}
          <span className="text-blue-400 font-extrabold">AI</span>
        </h1>
      </div>

      {/* Taglines + Get Started CTA */}
      <div className="mt-6 space-y-2.5 flex flex-col items-center">
        <p
          style={{ opacity: tag1P * outFade, transform: `translateY(${(1 - tag1P) * 16}px)` }}
          className="text-xs sm:text-base md:text-lg font-bold tracking-[0.22em] text-slate-100 uppercase"
        >
          INTELLIGENCE BEHIND EVERY DELIVERY.
        </p>
        <p
          style={{ opacity: tag2P * outFade, transform: `translateY(${(1 - tag2P) * 14}px)` }}
          className="text-[11px] sm:text-sm font-extrabold tracking-[0.35em] text-emerald-400 uppercase"
        >
          OPTIMIZE. DISPATCH. ADAPT.
        </p>

        {tag2P > 0.35 && onStart && (
          <button
            type="button"
            onClick={onStart}
            style={{ opacity: tag2P * outFade }}
            className="pointer-events-auto mt-3 fm-btn-shimmer inline-flex items-center gap-2 px-7 py-3 rounded-full text-sm font-black bg-emerald-500 hover:bg-emerald-400 text-[#041d11] shadow-[0_0_28px_rgba(16,185,129,0.65)] transition"
          >
            Get started <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
