import React from 'react';
import { FleetTruckSvg } from './FleetTruckSvg';

/**
 * Renders glowing rotating wheel-style Start (top-left) and End (bottom-right)
 * hubs strictly OUTSIDE the Login/Sign Up card, with branded FLEETMIND trucks
 * travelling strictly sequentially along the outer perimeter boundary —
 * ZERO intersections, ZERO passovers, ZERO overlaps inside the form.
 *
 * Schedule (10s cycle):
 * - Top edge (one-way L->R):    Truck 1 (0–5s), then Truck 2 (5–10s)
 * - Right edge (one-way T->B):  Single truck at a time (2.5–7.5s)
 * - Bottom edge (alternating!): L->R (0–5s), THEN opposite R->L (5–10s)
 * - Left edge (one-way T->B):   Single truck at a time (5–10s)
 */
export const CardBoundaryTrucks: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative p-10 sm:p-12 group">
      {/* Glowing outer road track hugging the card boundary */}
      <div className="pointer-events-none absolute inset-6 rounded-[2rem] border-2 border-dashed border-emerald-400/40 shadow-[0_0_38px_rgba(16,185,129,0.18)] transition-all duration-300 group-hover:border-emerald-400/65 group-hover:shadow-[0_0_52px_rgba(16,185,129,0.28)]" />
      <div className="pointer-events-none absolute inset-5 rounded-[2.25rem] border border-sky-400/25 transition-all duration-300 group-hover:border-sky-400/50" />

      {/* Subtle floating sparkle stars near the corners */}
      <span className="fm-sparkle-dot top-3 left-16 bg-emerald-300" style={{ animationDelay: '0s' }} />
      <span className="fm-sparkle-dot top-14 left-3 bg-teal-300" style={{ animationDelay: '0.8s' }} />
      <span className="fm-sparkle-dot bottom-3 right-16 bg-sky-300" style={{ animationDelay: '0.4s' }} />
      <span className="fm-sparkle-dot bottom-14 right-3 bg-cyan-300" style={{ animationDelay: '1.2s' }} />
      <span className="fm-sparkle-dot top-3 right-10 bg-amber-200" style={{ animationDelay: '1.6s' }} />
      <span className="fm-sparkle-dot bottom-3 left-10 bg-emerald-200" style={{ animationDelay: '2.0s' }} />

      {/* TOP EDGE: strictly one-after-another Left -> Right (never overlaps) */}
      <div className="pointer-events-none absolute top-[6px] left-12 right-12 h-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-seq-track fm-seq-top-1">
          <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" showBeam={false} className="w-[74px] h-auto drop-shadow-[0_0_12px_rgba(16,185,129,0.65)]" />
        </div>
        <div className="fm-seq-track fm-seq-top-2">
          <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-[70px] h-auto drop-shadow-[0_0_12px_rgba(14,165,233,0.6)]" />
        </div>
      </div>

      {/* BOTTOM EDGE: alternating turns! First L->R (0-5s), then opposite R->L (5-10s) */}
      <div className="pointer-events-none absolute bottom-[6px] left-12 right-12 h-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-seq-track fm-seq-bot-lr">
          <FleetTruckSvg color="amber" label="FLEETMIND" direction="right" showBeam={false} className="w-[72px] h-auto drop-shadow-[0_0_12px_rgba(245,158,11,0.6)]" />
        </div>
        <div className="fm-seq-track fm-seq-bot-rl">
          <FleetTruckSvg color="violet" label="FLEETMIND" direction="left" showBeam={false} className="w-[72px] h-auto drop-shadow-[0_0_12px_rgba(139,92,246,0.6)]" />
        </div>
      </div>

      {/* RIGHT EDGE: single truck gliding Top -> Bottom (no passover) */}
      <div className="pointer-events-none absolute top-12 bottom-12 right-[6px] w-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-seq-vert fm-seq-right">
          <div className="rotate-90 origin-center">
            <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" showBeam={false} className="w-[68px] h-auto drop-shadow-[0_0_12px_rgba(16,185,129,0.6)]" />
          </div>
        </div>
      </div>

      {/* LEFT EDGE: single truck gliding Top -> Bottom (no passover) */}
      <div className="pointer-events-none absolute top-12 bottom-12 left-[6px] w-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-seq-vert fm-seq-left">
          <div className="rotate-90 origin-center">
            <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-[68px] h-auto drop-shadow-[0_0_12px_rgba(14,165,233,0.6)]" />
          </div>
        </div>
      </div>

      {/* TOP-LEFT GLOWING WHEEL-TYPE START POINT */}
      <div className="pointer-events-none absolute top-0 left-0 z-30" aria-hidden="true">
        <div className="fm-wheel-halo-emerald w-12 h-12 rounded-full bg-[#07101f] border-2 border-emerald-400 flex items-center justify-center relative">
          <span className="animate-ping absolute inset-0 rounded-full border border-emerald-300/60" />
          <svg viewBox="0 0 40 40" className="w-9 h-9 fm-wheel">
            <circle cx="20" cy="20" r="16" fill="none" stroke="#10b981" strokeWidth="3.5" strokeDasharray="5 3" />
            <circle cx="20" cy="20" r="10" fill="none" stroke="#6ee7b7" strokeWidth="1.8" />
            <line x1="20" y1="4" x2="20" y2="36" stroke="#d1fae5" strokeWidth="1.6" />
            <line x1="4" y1="20" x2="36" y2="20" stroke="#d1fae5" strokeWidth="1.6" />
            <line x1="9" y1="9" x2="31" y2="31" stroke="#6ee7b7" strokeWidth="1.4" />
            <line x1="31" y1="9" x2="9" y2="31" stroke="#6ee7b7" strokeWidth="1.4" />
            <circle cx="20" cy="20" r="4" fill="#34d399" />
          </svg>
          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-emerald-400 text-[#041d11] text-[8px] font-black tracking-widest shadow-[0_0_12px_rgba(52,211,153,0.8)]">
            START
          </span>
        </div>
      </div>

      {/* BOTTOM-RIGHT GLOWING WHEEL-TYPE END POINT */}
      <div className="pointer-events-none absolute bottom-0 right-0 z-30" aria-hidden="true">
        <div className="fm-wheel-halo-sky w-12 h-12 rounded-full bg-[#07101f] border-2 border-sky-400 flex items-center justify-center relative">
          <span className="animate-ping absolute inset-0 rounded-full border border-sky-300/60" style={{ animationDelay: '0.8s' }} />
          <svg viewBox="0 0 40 40" className="w-9 h-9 fm-wheel">
            <circle cx="20" cy="20" r="16" fill="none" stroke="#0ea5e9" strokeWidth="3.5" strokeDasharray="5 3" />
            <circle cx="20" cy="20" r="10" fill="none" stroke="#7dd3fc" strokeWidth="1.8" />
            <line x1="20" y1="4" x2="20" y2="36" stroke="#e0f2fe" strokeWidth="1.6" />
            <line x1="4" y1="20" x2="36" y2="20" stroke="#e0f2fe" strokeWidth="1.6" />
            <line x1="9" y1="9" x2="31" y2="31" stroke="#7dd3fc" strokeWidth="1.4" />
            <line x1="31" y1="9" x2="9" y2="31" stroke="#7dd3fc" strokeWidth="1.4" />
            <circle cx="20" cy="20" r="4" fill="#38bdf8" />
          </svg>
          <span className="absolute -top-5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-sky-400 text-[#041d11] text-[8px] font-black tracking-widest shadow-[0_0_12px_rgba(56,189,248,0.8)]">
            END
          </span>
        </div>
      </div>

      {/* Actual Login / Sign Up Card */}
      <div className="relative z-10">{children}</div>
    </div>
  );
};
