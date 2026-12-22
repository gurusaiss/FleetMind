import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { FleetMindBrandReveal } from './FleetMindBrandReveal';
import { IntroAudioEngine } from './IntroAudio';
import {
  easeInOutCubic,
  easeOutCubic,
  rangeProgress,
  ROUTES,
  SELECTED_ROUTES,
  TIMELINE,
} from './introData';
import { SmokeCanvas } from './SmokeCanvas';
import { TruckMarker } from './TruckMarker';

interface FleetMindIntroProps {
  onComplete: () => void;
}

interface TruckPose {
  x: number;
  y: number;
  angle: number;
}

const DEFAULT_POSES: Record<string, TruckPose> = {
  T1: { x: 105, y: 215, angle: 0 },
  T2: { x: 110, y: 385, angle: 0 },
  T3: { x: 120, y: 585, angle: 0 },
  T4: { x: 1170, y: 615, angle: 180 },
};

/**
 * FLEETMIND AI — 32-second Cinematic Product Launch Intro
 * 0-4s   Scene 01: Logistics network awakens (8 distinct road geometries)
 * 4-8s   Scene 02: 4 trucks waiting at hotspots + network scan
 * 8-12s  Scene 03: Intelligent route selection + tangent-aligned truck dispatch
 * 12-17s Scene 04: Tracking zoom + TRUCK 02 mechanical breakdown on ROUTE 04
 * 17-22s Scene 05: Procedural Canvas smoke emerges from TRUCK 02 & fills screen
 * 22-27s Scene 06: Tiny light flare -> FLEETMIND AI surges out in 3D perspective
 * 27-30s Scene 07: Brand tagline + restored calm logistics network
 * 30-32s Scene 08: Seamless fade directly into the real application
 */
export const FleetMindIntro: React.FC<FleetMindIntroProps> = ({ onComplete }) => {
  const [t, setT] = useState(0);
  const [muted, setMuted] = useState(true);
  const [poses, setPoses] = useState<Record<string, TruckPose>>(DEFAULT_POSES);

  const timeRef = useRef(0);
  const originNormRef = useRef({ x: 0.5, y: 0.5 });
  const pathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const audioRef = useRef<IntroAudioEngine | null>(null);
  const finishedRef = useRef(false);
  const startWallRef = useRef(performance.now());

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, []);

  useEffect(() => {
    const engine = new IntroAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    audioRef.current?.setMuted(next);
  };

  const handleReplay = () => {
    finishedRef.current = false;
    audioRef.current?.resetCues();
    startWallRef.current = performance.now();
    timeRef.current = 0;
    setT(0);
  };

  const handleSkip = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onComplete();
  };

  // Single master requestAnimationFrame timeline (no fragile setTimeout chains!)
  useEffect(() => {
    if (prefersReducedMotion) {
      timeRef.current = 27.5;
      setT(27.5);
      const id = window.setTimeout(() => handleSkip(), 2600);
      return () => clearTimeout(id);
    }

    let rafId = 0;
    startWallRef.current = performance.now();

    const sampleRoute = (routeId: string, frac: number): TruckPose | null => {
      const el = pathRefs.current[routeId];
      if (!el) return null;
      const totalLen = el.getTotalLength();
      const clamped = Math.max(0, Math.min(1, frac));
      const d = clamped * totalLen;
      const p1 = el.getPointAtLength(d);
      const p2 = el.getPointAtLength(Math.min(totalLen, d + 2));
      const pPrev = el.getPointAtLength(Math.max(0, d - 2));
      const dx = p2.x - pPrev.x;
      const dy = p2.y - pPrev.y;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      return { x: p1.x, y: p1.y, angle };
    };

    const tick = (now: number) => {
      const elapsed = Math.min(TIMELINE.total, (now - startWallRef.current) / 1000);
      timeRef.current = elapsed;
      audioRef.current?.syncToTime(elapsed);

      // Compute exact road-tangent positions for all 4 trucks
      const nextPoses: Record<string, TruckPose> = {};

      // Route 02 / Truck 01 (staggered departure at 9.0s)
      const p1Move = elapsed < 9.0 ? 0 : elapsed < 26.5 ? easeInOutCubic(rangeProgress(elapsed, 9.0, 20.0)) * 0.72 : (0.72 + rangeProgress(elapsed, 26.5, 32.0) * 0.25) % 1;
      nextPoses.T1 = sampleRoute('R02', p1Move) || DEFAULT_POSES.T1;

      // Route 04 / Truck 02 (departs 8.8s, slows & stops at ~46% for breakdown at 13.6s, resumes in restored scene 27s+)
      let p2Move = 0;
      if (elapsed >= 8.8 && elapsed < 13.8) {
        p2Move = easeOutCubic(rangeProgress(elapsed, 8.8, 13.8)) * 0.46;
      } else if (elapsed >= 13.8 && elapsed < 26.8) {
        p2Move = 0.46;
      } else if (elapsed >= 26.8) {
        p2Move = 0.46 + easeOutCubic(rangeProgress(elapsed, 26.8, 32.0)) * 0.4;
      }
      const rawT2 = sampleRoute('R04', p2Move) || DEFAULT_POSES.T2;
      nextPoses.T2 = rawT2;

      // Hand off TRUCK 02's exact normalized screen coordinates to SmokeCanvas
      originNormRef.current = {
        x: rawT2.x / 1280,
        y: rawT2.y / 720,
      };

      // Route 06 / Truck 03 (staggered departure at 9.3s)
      const p3Move = elapsed < 9.3 ? 0 : elapsed < 26.5 ? easeInOutCubic(rangeProgress(elapsed, 9.3, 21.0)) * 0.68 : 0.68 + rangeProgress(elapsed, 26.5, 32.0) * 0.24;
      nextPoses.T3 = sampleRoute('R06', p3Move) || DEFAULT_POSES.T3;

      // Route 08 / Truck 04 (staggered departure at 9.6s)
      const p4Move = elapsed < 9.6 ? 0 : elapsed < 26.5 ? easeInOutCubic(rangeProgress(elapsed, 9.6, 21.5)) * 0.65 : 0.65 + rangeProgress(elapsed, 26.5, 32.0) * 0.25;
      nextPoses.T4 = sampleRoute('R08', p4Move) || DEFAULT_POSES.T4;

      setPoses(nextPoses);
      setT(elapsed);

      if (elapsed >= TIMELINE.total && !finishedRef.current) {
        finishedRef.current = true;
        onComplete();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete, prefersReducedMotion]);

  // Derived scene flags
  const networkOpacity = easeOutCubic(rangeProgress(t, 0.2, 2.2));
  const showTrucks = t >= 4.0;
  const scanActive = t >= 4.4 && t < 8.4;
  const selectionP = easeOutCubic(rangeProgress(t, 8.0, 9.2));
  const isBreakdown = t >= 12.6 && t < 26.5;
  const showRestored = t >= 26.5;
  const transitionOutP = rangeProgress(t, 30.2, 32.0);

  // Subtle mechanical shake just before TRUCK 02 stops (12.4 - 13.8s)
  const t2Jitter = t >= 12.4 && t < 13.8 ? Math.sin(t * 58) * 2.2 : 0;

  // Cinematic camera framing (slow aerial push -> zoom onto TRUCK 02 breakdown -> smooth pull back)
  let camScale = 1 + easeOutCubic(rangeProgress(t, 0, 4)) * 0.04;
  let camTx = 0;
  let camTy = 0;
  if (t >= 12.0 && t < 17.5) {
    const z = easeInOutCubic(rangeProgress(t, 12.0, 14.2));
    camScale = 1.04 + z * 0.58;
    // Center camera gently on TRUCK 02 (around x=615, y=385 in 1280x720)
    camTx = (640 - poses.T2.x) * z * 0.35;
    camTy = (360 - poses.T2.y) * z * 0.35;
  } else if (t >= 17.5 && t < 26.5) {
    camScale = 1.45;
  } else if (t >= 26.5) {
    camScale = 1.02;
  }

  // Minimal scene headline text
  let hudTitle = '';
  let hudSub = '';
  let hudTone: 'neutral' | 'blue' | 'red' = 'neutral';

  if (t >= 4.5 && t < 6.4) {
    hudTitle = 'ANALYZING 08 ROUTE POSSIBILITIES';
  } else if (t >= 6.4 && t < 8.1) {
    hudTitle = 'OPTIMIZING FLEET ASSIGNMENTS';
    hudTone = 'blue';
  } else if (t >= 8.2 && t < 10.1) {
    hudTitle = 'OPTIMAL ROUTES SELECTED';
    hudSub = 'FLEET DISPATCH INITIATED';
    hudTone = 'blue';
  } else if (t >= 10.1 && t < 12.1) {
    hudTitle = '8 ROUTES. 4 INTELLIGENT ASSIGNMENTS.';
    hudSub = 'ONE OPTIMIZED FLEET.';
  } else if (t >= 12.7 && t < 17.2) {
    hudTitle = 'VEHICLE DISRUPTION DETECTED';
    hudSub = 'TRUCK 02 — ROUTE INTERRUPTED • DELIVERY NETWORK AT RISK';
    hudTone = 'red';
  }

  const progressPct = Math.min(100, (t / TIMELINE.total) * 100);

  return (
    <div
      className="fixed inset-0 w-screen h-[100dvh] bg-[#080B12] text-[#F8FAFC] overflow-hidden z-50 select-none"
      style={{ opacity: 1 - transitionOutP }}
    >
      {/* Subtle obsidian vignette & atmospheric radial glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(65% 55% at 50% 50%, rgba(59,130,246,0.08) 0%, rgba(8,11,18,0.92) 70%, #080B12 100%)',
        }}
      />

      {/* SCENE 01–04 & 07: Road Network + 8 Distinct Routes + 4 Tangent-Aligned Trucks */}
      <div
        className="absolute inset-0 flex items-center justify-center transition-transform duration-75 will-change-transform"
        style={{
          opacity:
            t < 22.0
              ? networkOpacity
              : showRestored
              ? easeOutCubic(rangeProgress(t, 26.5, 29.0)) * 0.45
              : 0.08,
          transform: `scale(${camScale}) translate(${camTx}px, ${camTy}px)`,
        }}
      >
        <svg viewBox="0 0 1280 720" className="w-full h-full max-w-[1600px]" preserveAspectRatio="xMidYMid meet">
          <defs>
            <filter id="fm-glow-blue" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="fm-glow-red" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="fm-scan-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(59,130,246,0)" />
              <stop offset="50%" stopColor="rgba(16,185,129,0.5)" />
              <stop offset="100%" stopColor="rgba(59,130,246,0)" />
            </linearGradient>
          </defs>

          {/* Subtle technical dark-grid roadbed */}
          <g opacity="0.16">
            {Array.from({ length: 16 }).map((_, i) => (
              <line key={`v${i}`} x1={i * 80} y1="0" x2={i * 80} y2="720" stroke="#334155" strokeWidth="0.6" />
            ))}
            {Array.from({ length: 10 }).map((_, i) => (
              <line key={`h${i}`} x1="0" y1={i * 80} x2="1280" y2={i * 80} stroke="#334155" strokeWidth="0.6" />
            ))}
          </g>

          {/* 8 Distinct Road Geometries */}
          {ROUTES.map((r) => {
            const isSelected = r.selected;
            const isBrokenRoute = isBreakdown && r.id === 'R04';
            const baseOpacity = selectionP > 0 && !isSelected ? 1 - selectionP * 0.68 : 1;
            const activeColor = isBrokenRoute ? '#EF4444' : r.color;

            return (
              <g key={r.id} style={{ opacity: baseOpacity }}>
                {/* Realistic black asphalt roadbed */}
                <path
                  d={r.d}
                  fill="none"
                  stroke="#111318"
                  strokeWidth="22"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Subtle shoulder edge borders */}
                <path
                  d={r.d}
                  fill="none"
                  stroke="rgba(245,247,250,0.14)"
                  strokeWidth="23.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={r.d}
                  fill="none"
                  stroke="#111318"
                  strokeWidth="20"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Illuminated path overlay when selected */}
                {isSelected && (selectionP > 0 || showRestored) && (
                  <path
                    d={r.d}
                    fill="none"
                    stroke={activeColor}
                    strokeWidth={isBrokenRoute ? '5.5' : '4.5'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter={isBrokenRoute ? 'url(#fm-glow-red)' : 'url(#fm-glow-blue)'}
                    opacity={showRestored ? 0.85 : selectionP}
                  />
                )}

                {/* Master SVG path used for exact getPointAtLength() truck alignment + white lane dashes */}
                <path
                  ref={(el) => {
                    pathRefs.current[r.id] = el;
                  }}
                  d={r.d}
                  fill="none"
                  stroke={isSelected && selectionP > 0 ? '#F8FAFC' : '#94A3B8'}
                  strokeWidth="1.6"
                  strokeDasharray="10 10"
                  className={isBrokenRoute ? '' : 'fm-route-flow'}
                  opacity={isSelected && selectionP > 0 ? 0.85 : 0.45}
                />

                {/* Crisp Route Identifier Label */}
                <g transform={`translate(${r.labelX}, ${r.labelY})`}>
                  <rect
                    x="-36"
                    y="-11"
                    width="72"
                    height="18"
                    rx="9"
                    fill="rgba(8,11,18,0.9)"
                    stroke={isSelected && selectionP > 0 ? activeColor : '#475569'}
                    strokeWidth={isSelected && selectionP > 0 ? '1.3' : '0.8'}
                  />
                  <text
                    textAnchor="middle"
                    y="1.5"
                    fill={isSelected && selectionP > 0 ? (isBrokenRoute ? '#FCA5A5' : '#F8FAFC') : '#94A3B8'}
                    fontSize="8.8"
                    fontWeight="800"
                    fontFamily="ui-monospace, monospace"
                    letterSpacing="0.8"
                  >
                    {r.label}
                  </text>
                </g>

                {/* Hotspot Start Marker for the 4 truck depots */}
                {isSelected && showTrucks && (
                  <g transform={`translate(${r.hotspotX}, ${r.hotspotY})`}>
                    <circle r="18" fill="none" stroke={r.color} strokeWidth="1.5" opacity="0.55" className="animate-ping" />
                    <circle r="6" fill={r.color} />
                  </g>
                )}
              </g>
            );
          })}

          {/* Scene 02: Intelligence scanning bar across the network */}
          {scanActive && (
            <rect
              x={(rangeProgress(t, 4.4, 8.2) * 1400 - 120)}
              y="0"
              width="120"
              height="720"
              fill="url(#fm-scan-grad)"
              opacity="0.55"
            />
          )}

          {/* Scene 02–04 & 07: Four Realistic Commercial Trucks aligned to road tangent */}
          {showTrucks &&
            SELECTED_ROUTES.map((r) => {
              const id = r.truckId || 'T1';
              const pose = poses[id] || DEFAULT_POSES[id];
              const disrupted = isBreakdown && id === 'T2';
              const assignmentTag =
                t >= 8.2 && t < 12.2 ? `${r.truckLabel} → ${r.label}` : r.truckLabel || id;
              return (
                <TruckMarker
                  key={id}
                  x={pose.x}
                  y={pose.y}
                  angleDeg={pose.angle}
                  label={assignmentTag}
                  accent={r.color}
                  isDisrupted={disrupted}
                  jitter={id === 'T2' ? t2Jitter : 0}
                  scale={disrupted ? 1.18 : 1}
                />
              );
            })}
        </svg>
      </div>

      {/* SCENE 05: Full-Screen Procedural Volumetric Canvas Smoke */}
      <SmokeCanvas timeRef={timeRef} originNormRef={originNormRef} />

      {/* SCENE 06 & 07: 3D Perspective Brand Reveal & Tagline */}
      <FleetMindBrandReveal t={t} />

      {/* Crisp Minimal Cinematic Overlay Caption (Scenes 02–04) */}
      {hudTitle && t < 17.8 && (
        <div
          key={hudTitle}
          className="pointer-events-none fixed inset-x-0 top-8 sm:top-11 z-30 flex flex-col items-center px-4 text-center animate-view"
        >
          <div
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-black tracking-[0.22em] border backdrop-blur-md shadow-xl ${
              hudTone === 'red'
                ? 'bg-red-950/75 border-red-500/60 text-red-200'
                : hudTone === 'blue'
                ? 'bg-blue-950/70 border-blue-400/50 text-blue-100'
                : 'bg-[#080B12]/75 border-white/20 text-slate-100'
            }`}
          >
            {hudTone === 'red' && <AlertTriangle className="w-3.5 h-3.5 text-red-400 animate-pulse" />}
            {hudTitle}
          </div>
          {hudSub && (
            <div
              className={`mt-2 text-[10px] sm:text-xs font-bold tracking-[0.24em] ${
                hudTone === 'red' ? 'text-red-300' : 'text-emerald-300'
              }`}
            >
              {hudSub}
            </div>
          )}
        </div>
      )}

      {/* Always-Visible Centered Bottom Control Dock */}
      <div className="fixed left-1/2 -translate-x-1/2 bottom-5 sm:bottom-6 z-[9999] flex flex-col items-center gap-2 max-w-[95vw]">
        <div className="flex items-center gap-2 p-1.5 rounded-full bg-[#070d19]/85 border border-white/20 backdrop-blur-xl shadow-[0_14px_42px_rgba(0,0,0,0.8)]">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? 'Turn sound on' : 'Mute sound'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap border transition ${
              muted
                ? 'bg-white/10 hover:bg-white/20 text-amber-300 border-amber-300/40'
                : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-400/50'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? 'Sound On' : 'Mute'}</span>
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay intro"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap bg-white/10 hover:bg-white/20 text-white border border-white/20 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>

          <button
            type="button"
            onClick={handleSkip}
            className="fm-btn-shimmer inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-black whitespace-nowrap bg-emerald-500 hover:bg-emerald-400 text-[#041d11] shadow-[0_0_22px_rgba(16,185,129,0.55)] transition"
          >
            <span>Skip Intro</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Hairline cinematic progress bar */}
        <div className="w-56 sm:w-72 h-[2px] rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-emerald-400 to-white transition-all duration-75"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
