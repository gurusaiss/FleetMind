import React from 'react';
import { FleetTruckSvg } from './FleetTruckSvg';

/**
 * Card-scoped diagonal Start -> End highway rendered strictly INSIDE
 * the Login / Sign Up card, with multiple FLEETMIND trucks moving in
 * both directions between Start Hub and End Zone.
 */
export const DiagonalTruckHighway: React.FC = () => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl z-0" aria-hidden="true">
      {/* Subtle dark grid inside card */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.28) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Diagonal Highway running corner-to-corner inside the card */}
      <div className="fm-card-diag-highway">
        <div className="fm-card-diag-road">
          <div className="fm-diag-rail fm-diag-rail-top" />
          <div className="fm-diag-lane-divider" />
          <div className="fm-diag-rail fm-diag-rail-bottom" />

          {/* Forward lane: Start -> End */}
          <div className="fm-card-lane fm-card-lane-fwd">
            <div className="fm-card-truck-fwd fm-delay-0">
              <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" className="w-[108px] h-auto drop-shadow-[0_6px_14px_rgba(16,185,129,0.4)]" />
            </div>
            <div className="fm-card-truck-fwd fm-card-delay-1">
              <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" className="w-[102px] h-auto drop-shadow-[0_6px_14px_rgba(14,165,233,0.4)]" />
            </div>
            <div className="fm-card-truck-fwd fm-card-delay-2">
              <FleetTruckSvg color="amber" label="FLEETMIND" direction="right" className="w-[98px] h-auto drop-shadow-[0_6px_14px_rgba(245,158,11,0.35)]" />
            </div>
          </div>

          {/* Reverse lane: End -> Start */}
          <div className="fm-card-lane fm-card-lane-rev">
            <div className="fm-card-truck-rev fm-delay-0">
              <FleetTruckSvg color="sky" label="FLEETMIND" direction="left" className="w-[106px] h-auto drop-shadow-[0_6px_14px_rgba(14,165,233,0.38)]" />
            </div>
            <div className="fm-card-truck-rev fm-card-delay-1">
              <FleetTruckSvg color="emerald" label="FLEETMIND" direction="left" className="w-[102px] h-auto drop-shadow-[0_6px_14px_rgba(16,185,129,0.4)]" />
            </div>
            <div className="fm-card-truck-rev fm-card-delay-2">
              <FleetTruckSvg color="violet" label="FLEETMIND" direction="left" className="w-[96px] h-auto drop-shadow-[0_6px_14px_rgba(139,92,246,0.35)]" />
            </div>
          </div>
        </div>
      </div>

      {/* Start Point badge pinned to top-left corner of the card */}
      <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#060c18]/85 border border-emerald-500/45 shadow">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-300">Start</span>
      </div>

      {/* End Point badge pinned to bottom-right corner of the card */}
      <div className="absolute bottom-3.5 right-3.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#060c18]/85 border border-sky-500/45 shadow">
        <span className="text-[9px] font-extrabold uppercase tracking-widest text-sky-300">End</span>
        <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
      </div>

      {/* Soft dark readability vignette so inputs & text stay razor sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(11,18,34,0.84) 0%, rgba(11,18,34,0.42) 65%, rgba(11,18,34,0.18) 100%)',
        }}
      />
    </div>
  );
};
