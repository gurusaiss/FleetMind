import React from 'react';
import { FleetTruckSvg } from './FleetTruckSvg';

/**
 * Login / Sign Up card boundary animation:
 * - Rotating glowing START wheel at top-left corner (outside card).
 * - Rotating glowing END wheel at bottom-right corner (outside card).
 * - Two clean one-way routes strictly hugging the OUTSIDE perimeter:
 *   * Upper path: Top edge (L->R, 2 spaced trucks) -> Right edge (T->B, 2 spaced trucks) -> END
 *   * Lower path: Left edge (T->B, 2 spaced trucks) -> Bottom edge (L->R, 2 spaced trucks) -> END
 * Every single truck starts at START, ends strictly AT END, never overshoots,
 * and never stops short or overlaps another truck.
 */
export const CardBoundaryTrucks: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative p-11 sm:p-12 group">
      {/* Outer dashed glowing road track hugging the card boundary */}
      <div className="pointer-events-none absolute inset-6 rounded-[2rem] border-2 border-dashed border-emerald-400/40 shadow-[0_0_38px_rgba(16,185,129,0.16)] transition-all duration-300 group-hover:border-emerald-400/65" />
      <div className="pointer-events-none absolute inset-5 rounded-[2.25rem] border border-sky-400/20" />

      {/* Subtle corner sparkles */}
      <span className="fm-sparkle-dot top-3 left-16 bg-emerald-300" style={{ animationDelay: '0s' }} />
      <span className="fm-sparkle-dot top-16 left-3 bg-teal-300" style={{ animationDelay: '0.7s' }} />
      <span className="fm-sparkle-dot bottom-3 right-16 bg-sky-300" style={{ animationDelay: '0.4s' }} />
      <span className="fm-sparkle-dot bottom-16 right-3 bg-cyan-300" style={{ animationDelay: '1.1s' }} />

      {/* TOP EDGE (Start -> Right corner): 2 evenly spaced trucks, strictly Left -> Right */}
      <div className="pointer-events-none absolute top-[6px] left-12 right-12 h-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-perim-h fm-perim-top-1">
          <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" showBeam={false} className="w-[68px] h-auto drop-shadow-[0_0_10px_rgba(16,185,129,0.65)]" />
        </div>
        <div className="fm-perim-h fm-perim-top-2">
          <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-[68px] h-auto drop-shadow-[0_0_10px_rgba(14,165,233,0.6)]" />
        </div>
      </div>

      {/* RIGHT EDGE (Right corner -> END wheel): 2 evenly spaced trucks, strictly Top -> Bottom */}
      <div className="pointer-events-none absolute top-12 bottom-12 right-[6px] w-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-perim-v fm-perim-right-1">
          <div className="rotate-90 origin-center">
            <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" showBeam={false} className="w-[64px] h-auto drop-shadow-[0_0_10px_rgba(16,185,129,0.6)]" />
          </div>
        </div>
        <div className="fm-perim-v fm-perim-right-2">
          <div className="rotate-90 origin-center">
            <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-[64px] h-auto drop-shadow-[0_0_10px_rgba(14,165,233,0.55)]" />
          </div>
        </div>
      </div>

      {/* LEFT EDGE (START wheel -> Left bottom corner): 2 evenly spaced trucks, strictly Top -> Bottom */}
      <div className="pointer-events-none absolute top-12 bottom-12 left-[6px] w-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-perim-v fm-perim-left-1">
          <div className="rotate-90 origin-center">
            <FleetTruckSvg color="amber" label="FLEETMIND" direction="right" showBeam={false} className="w-[64px] h-auto drop-shadow-[0_0_10px_rgba(245,158,11,0.55)]" />
          </div>
        </div>
        <div className="fm-perim-v fm-perim-left-2">
          <div className="rotate-90 origin-center">
            <FleetTruckSvg color="violet" label="FLEETMIND" direction="right" showBeam={false} className="w-[64px] h-auto drop-shadow-[0_0_10px_rgba(139,92,246,0.55)]" />
          </div>
        </div>
      </div>

      {/* BOTTOM EDGE (Left bottom corner -> END wheel): 2 evenly spaced trucks, strictly Left -> Right */}
      <div className="pointer-events-none absolute bottom-[6px] left-12 right-12 h-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-perim-h fm-perim-bot-1">
          <FleetTruckSvg color="amber" label="FLEETMIND" direction="right" showBeam={false} className="w-[68px] h-auto drop-shadow-[0_0_10px_rgba(245,158,11,0.55)]" />
        </div>
        <div className="fm-perim-h fm-perim-bot-2">
          <FleetTruckSvg color="violet" label="FLEETMIND" direction="right" showBeam={false} className="w-[68px] h-auto drop-shadow-[0_0_10px_rgba(139,92,246,0.55)]" />
        </div>
      </div>

      {/* TOP-LEFT GLOWING WHEEL START POINT */}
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

      {/* BOTTOM-RIGHT GLOWING WHEEL END POINT */}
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

      {/* The clean Login / Sign Up Card inside */}
      <div className="relative z-10">{children}</div>
    </div>
  );
};
