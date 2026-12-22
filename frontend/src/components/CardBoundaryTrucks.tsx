import React from 'react';
import { FleetTruckSvg } from './FleetTruckSvg';

/**
 * Renders the Start (top-left) and End (bottom-right) rotating wheel hubs
 * OUTSIDE the Login/Sign Up card, with branded FLEETMIND trucks travelling
 * strictly along the OUTSIDE perimeter boundary of the card (both paths:
 * Top -> Right and Left -> Bottom) — never inside the card form.
 */
export const CardBoundaryTrucks: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative p-10 sm:p-12">
      {/* Outer dashed glowing road track hugging the card boundary */}
      <div className="pointer-events-none absolute inset-6 rounded-[2rem] border-2 border-dashed border-emerald-400/35 shadow-[0_0_32px_rgba(16,185,129,0.12)]" />
      <div className="pointer-events-none absolute inset-5 rounded-[2.25rem] border border-sky-400/20" />

      {/* TOP EDGE: Trucks moving left -> right (Start -> End, upper path) */}
      <div className="pointer-events-none absolute top-[6px] left-12 right-12 h-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-edge-track fm-edge-top-1">
          <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" showBeam={false} className="w-[74px] h-auto drop-shadow-[0_4px_10px_rgba(16,185,129,0.5)]" />
        </div>
        <div className="fm-edge-track fm-edge-top-2">
          <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-[70px] h-auto drop-shadow-[0_4px_10px_rgba(14,165,233,0.45)]" />
        </div>
      </div>

      {/* BOTTOM EDGE: Trucks moving left -> right (Start -> End, lower path) AND return */}
      <div className="pointer-events-none absolute bottom-[6px] left-12 right-12 h-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-edge-track fm-edge-bot-1">
          <FleetTruckSvg color="amber" label="FLEETMIND" direction="right" showBeam={false} className="w-[72px] h-auto drop-shadow-[0_4px_10px_rgba(245,158,11,0.45)]" />
        </div>
        <div className="fm-edge-track fm-edge-bot-rev">
          <FleetTruckSvg color="violet" label="FLEETMIND" direction="left" showBeam={false} className="w-[70px] h-auto drop-shadow-[0_4px_10px_rgba(139,92,246,0.45)]" />
        </div>
      </div>

      {/* RIGHT EDGE: Trucks moving top -> bottom along the right boundary toward End Wheel */}
      <div className="pointer-events-none absolute top-12 bottom-12 right-[6px] w-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-edge-vert fm-edge-right-1">
          <div className="rotate-90 origin-center">
            <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" showBeam={false} className="w-[68px] h-auto drop-shadow-[0_4px_10px_rgba(16,185,129,0.45)]" />
          </div>
        </div>
        <div className="fm-edge-vert fm-edge-right-rev">
          <div className="-rotate-90 origin-center">
            <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-[64px] h-auto drop-shadow-[0_4px_10px_rgba(14,165,233,0.45)]" />
          </div>
        </div>
      </div>

      {/* LEFT EDGE: Trucks moving top -> bottom along the left boundary from Start Wheel */}
      <div className="pointer-events-none absolute top-12 bottom-12 left-[6px] w-8 overflow-hidden z-20" aria-hidden="true">
        <div className="fm-edge-vert fm-edge-left-1">
          <div className="rotate-90 origin-center">
            <FleetTruckSvg color="amber" label="FLEETMIND" direction="right" showBeam={false} className="w-[66px] h-auto drop-shadow-[0_4px_10px_rgba(245,158,11,0.45)]" />
          </div>
        </div>
      </div>

      {/* TOP-LEFT WHEEL-TYPE START POINT (outside card corner) */}
      <div
        className="pointer-events-none absolute top-0 left-0 z-30 flex items-center gap-2"
        aria-hidden="true"
      >
        <div className="w-12 h-12 rounded-full bg-[#07101f] border-2 border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.65)] flex items-center justify-center relative">
          <svg viewBox="0 0 40 40" className="w-9 h-9 fm-wheel">
            <circle cx="20" cy="20" r="16" fill="none" stroke="#10b981" strokeWidth="3.5" strokeDasharray="5 3" />
            <circle cx="20" cy="20" r="10" fill="none" stroke="#34d399" strokeWidth="1.8" />
            <line x1="20" y1="4" x2="20" y2="36" stroke="#a7f3d0" strokeWidth="1.6" />
            <line x1="4" y1="20" x2="36" y2="20" stroke="#a7f3d0" strokeWidth="1.6" />
            <line x1="9" y1="9" x2="31" y2="31" stroke="#6ee7b7" strokeWidth="1.4" />
            <line x1="31" y1="9" x2="9" y2="31" stroke="#6ee7b7" strokeWidth="1.4" />
            <circle cx="20" cy="20" r="4" fill="#10b981" />
          </svg>
          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-emerald-500 text-[#041d11] text-[8px] font-black tracking-widest shadow">
            START
          </span>
        </div>
      </div>

      {/* BOTTOM-RIGHT WHEEL-TYPE END POINT (outside card corner) */}
      <div
        className="pointer-events-none absolute bottom-0 right-0 z-30 flex items-center gap-2"
        aria-hidden="true"
      >
        <div className="w-12 h-12 rounded-full bg-[#07101f] border-2 border-sky-400 shadow-[0_0_24px_rgba(14,165,233,0.65)] flex items-center justify-center relative">
          <svg viewBox="0 0 40 40" className="w-9 h-9 fm-wheel">
            <circle cx="20" cy="20" r="16" fill="none" stroke="#0ea5e9" strokeWidth="3.5" strokeDasharray="5 3" />
            <circle cx="20" cy="20" r="10" fill="none" stroke="#38bdf8" strokeWidth="1.8" />
            <line x1="20" y1="4" x2="20" y2="36" stroke="#bae6fd" strokeWidth="1.6" />
            <line x1="4" y1="20" x2="36" y2="20" stroke="#bae6fd" strokeWidth="1.6" />
            <line x1="9" y1="9" x2="31" y2="31" stroke="#7dd3fc" strokeWidth="1.4" />
            <line x1="31" y1="9" x2="9" y2="31" stroke="#7dd3fc" strokeWidth="1.4" />
            <circle cx="20" cy="20" r="4" fill="#0ea5e9" />
          </svg>
          <span className="absolute -top-5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-sky-400 text-[#041d11] text-[8px] font-black tracking-widest shadow">
            END
          </span>
        </div>
      </div>

      {/* The actual Login / Sign Up Card inside the boundary */}
      <div className="relative z-10">{children}</div>
    </div>
  );
};
