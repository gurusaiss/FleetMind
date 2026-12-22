import React from 'react';
import { FleetTruckSvg } from './FleetTruckSvg';

/**
 * Corner-to-corner diagonal highway animation for Sign In / Sign Up.
 * Displays a Start point and End point connected along the main diagonal,
 * with multiple real-world styled FLEETMIND trucks moving in BOTH directions.
 */
export const DiagonalTruckHighway: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {/* Ambient radial lighting */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(55% 45% at 12% 14%, rgba(16,185,129,0.18), transparent 65%), radial-gradient(55% 45% at 88% 86%, rgba(14,165,233,0.16), transparent 65%), radial-gradient(40% 35% at 50% 50%, rgba(16,185,129,0.06), transparent 70%)',
        }}
      />

      {/* Subtle perspective grid */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Diagonal Highway Container rotated corner-to-corner */}
      <div className="fm-diag-highway">
        {/* Dual-lane asphalt road band */}
        <div className="fm-diag-road">
          <div className="fm-diag-rail fm-diag-rail-top" />
          <div className="fm-diag-lane-divider" />
          <div className="fm-diag-rail fm-diag-rail-bottom" />

          {/* Upper lane: Start -> End (moving right along diagonal) */}
          <div className="fm-diag-lane fm-diag-lane-forward">
            <div className="fm-diag-truck-fwd fm-delay-0">
              <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" className="w-[155px] h-auto drop-shadow-[0_12px_24px_rgba(16,185,129,0.35)]" />
            </div>
            <div className="fm-diag-truck-fwd fm-delay-1">
              <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" className="w-[148px] h-auto drop-shadow-[0_12px_24px_rgba(14,165,233,0.35)]" />
            </div>
            <div className="fm-diag-truck-fwd fm-delay-2">
              <FleetTruckSvg color="amber" label="FLEETMIND" direction="right" className="w-[142px] h-auto drop-shadow-[0_12px_24px_rgba(245,158,11,0.32)]" />
            </div>
          </div>

          {/* Lower lane: End -> Start (moving left along diagonal) */}
          <div className="fm-diag-lane fm-diag-lane-reverse">
            <div className="fm-diag-truck-rev fm-delay-0">
              <FleetTruckSvg color="sky" label="FLEETMIND" direction="left" className="w-[152px] h-auto drop-shadow-[0_12px_24px_rgba(14,165,233,0.32)]" />
            </div>
            <div className="fm-diag-truck-rev fm-delay-1">
              <FleetTruckSvg color="emerald" label="FLEETMIND" direction="left" className="w-[146px] h-auto drop-shadow-[0_12px_24px_rgba(16,185,129,0.35)]" />
            </div>
            <div className="fm-diag-truck-rev fm-delay-2">
              <FleetTruckSvg color="violet" label="FLEETMIND" direction="left" className="w-[140px] h-auto drop-shadow-[0_12px_24px_rgba(139,92,246,0.3)]" />
            </div>
          </div>
        </div>
      </div>

      {/* Start Point Pin (Top-Left Corner) */}
      <div className="hidden sm:flex items-center gap-2.5 absolute top-5 left-5 px-3.5 py-2 rounded-2xl bg-[#0d1526]/90 border border-emerald-500/40 backdrop-blur-md shadow-xl">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400" />
        </span>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 leading-none">Start Point</div>
          <div className="text-xs font-extrabold text-white mt-0.5">Central Depot Hub</div>
        </div>
      </div>

      {/* End Point Pin (Bottom-Right Corner) */}
      <div className="hidden sm:flex items-center gap-2.5 absolute bottom-5 right-5 px-3.5 py-2 rounded-2xl bg-[#0d1526]/90 border border-sky-500/40 backdrop-blur-md shadow-xl">
        <div className="text-right">
          <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400 leading-none">End Point</div>
          <div className="text-xs font-extrabold text-white mt-0.5">Vizag Delivery Zone</div>
        </div>
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-400" />
        </span>
      </div>

      {/* Subtle counter-diagonal secondary route lines */}
      <svg className="absolute inset-0 w-full h-full opacity-25" preserveAspectRatio="none">
        <line x1="0%" y1="100%" x2="100%" y2="0%" stroke="url(#fm-cross-grad)" strokeWidth="1.5" strokeDasharray="8 12" />
        <defs>
          <linearGradient id="fm-cross-grad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
