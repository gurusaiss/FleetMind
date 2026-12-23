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
  initialMuted?: boolean;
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
 * FLEETMIND AI — 32s Cinematic Product Launch Intro:
 * - Unlit, foggy blind-curve accident-prone corridor on ROUTE 04
 *   (dark weathered jersey barrier + rubble + dead lamp, NO pre-impact beacons)
 * - Cold xenon headlight sweep reveals hazard at last second
 * - Red brake spike + post-impact hazard blinkers backlighting volumetric smoke
 * - Reveals "Don't wanna get wrecked?" -> 3D FLEETMIND AI -> "Get started"
 * - Sound ON by default + unified top-right controls (Sound, Replay, Skip to Login)
 */
export const FleetMindIntro: React.FC<FleetMindIntroProps> = ({
  onComplete,
  initialMuted = false,
}) => {
  const [t, setT] = useState(0);
  const [muted, setMuted] = useState(initialMuted);
  const [poses, setPoses] = useState<Record<string, TruckPose>>(DEFAULT_POSES);
  const [hazardPos, setHazardPos] = useState<{ x: number; y: number; angle: number }>({
    x: 690,
    y: 365,
    angle: -20,
  });

  const timeRef = useRef(0);
  const originNormRef = useRef({ x: 0.54, y: 0.51 });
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
    engine.setMuted(initialMuted);
    audioRef.current = engine;

    const unlock = () => engine.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      engine.dispose();
      audioRef.current = null;
    };
  }, [initialMuted]);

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
      const angle = (Math.atan2(p2.y - pPrev.y, p2.x - pPrev.x) * 180) / Math.PI;
      return { x: p1.x, y: p1.y, angle };
    };

    // Place the UNLIT concrete hazard just past the blind curve (~49% of ROUTE 04)
    const hz = sampleRoute('R04', 0.49);
    if (hz) setHazardPos(hz);

    const tick = (now: number) => {
      const elapsed = Math.min(TIMELINE.total, (now - startWallRef.current) / 1000);
      timeRef.current = elapsed;
      audioRef.current?.syncToTime(elapsed);

      const nextPoses: Record<string, TruckPose> = {};

      const p1Move =
        elapsed < 9.0
          ? 0
          : elapsed < 26.5
          ? easeInOutCubic(rangeProgress(elapsed, 9.0, 20.0)) * 0.72
          : (0.72 + rangeProgress(elapsed, 26.5, 32.0) * 0.25) % 1;
      nextPoses.T1 = sampleRoute('R02', p1Move) || DEFAULT_POSES.T1;

      let p2Move = 0;
      if (elapsed >= 8.8 && elapsed < 13.75) {
        p2Move = easeOutCubic(rangeProgress(elapsed, 8.8, 13.75)) * 0.455;
      } else if (elapsed >= 13.75 && elapsed < 26.8) {
        p2Move = 0.455;
      } else if (elapsed >= 26.8) {
        p2Move = 0.455 + easeOutCubic(rangeProgress(elapsed, 26.8, 32.0)) * 0.4;
      }
      const rawT2 = sampleRoute('R04', p2Move) || DEFAULT_POSES.T2;
      nextPoses.T2 = rawT2;

      originNormRef.current = { x: rawT2.x / 1280, y: rawT2.y / 720 };

      const p3Move =
        elapsed < 9.3
          ? 0
          : elapsed < 26.5
          ? easeInOutCubic(rangeProgress(elapsed, 9.3, 21.0)) * 0.68
          : 0.68 + rangeProgress(elapsed, 26.5, 32.0) * 0.24;
      nextPoses.T3 = sampleRoute('R06', p3Move) || DEFAULT_POSES.T3;

      const p4Move =
        elapsed < 9.6
          ? 0
          : elapsed < 26.5
          ? easeInOutCubic(rangeProgress(elapsed, 9.6, 21.5)) * 0.65
          : 0.65 + rangeProgress(elapsed, 26.5, 32.0) * 0.25;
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

  const networkOpacity = easeOutCubic(rangeProgress(t, 0.2, 2.2));
  const showTrucks = t >= 4.0;
  const scanActive = t >= 4.4 && t < 8.4;
  const selectionP = easeOutCubic(rangeProgress(t, 8.0, 9.2));
  const isBraking = t >= 12.5 && t < 13.75;
  const isBreakdown = t >= 13.6 && t < 26.5;
  const showRestored = t >= 26.5;
  const transitionOutP = rangeProgress(t, 30.2, 32.0);
  const t2Jitter = t >= 12.5 && t < 13.85 ? Math.sin(t * 62) * 2.4 : 0;

  let camScale = 1 + easeOutCubic(rangeProgress(t, 0, 4)) * 0.04;
  let camTx = 0;
  let camTy = 0;
  if (t >= 12.0 && t < 17.5) {
    const z = easeInOutCubic(rangeProgress(t, 12.0, 14.0));
    camScale = 1.04 + z * 0.72;
    camTx = (640 - poses.T2.x) * z * 0.42;
    camTy = (360 - poses.T2.y) * z * 0.42;
  } else if (t >= 17.5 && t < 26.5) {
    camScale = 1.5;
  }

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
  } else if (t >= 13.4 && t < 17.2) {
    hudTitle = 'UNLIT BLIND-CURVE HAZARD — IMPACT';
    hudSub = 'TRUCK 02 — ROUTE INTERRUPTED • DELIVERY NETWORK AT RISK';
    hudTone = 'red';
  }

  const progressPct = Math.min(100, (t / TIMELINE.total) * 100);

  return (
    <div
      className="fixed inset-0 w-screen h-[100dvh] bg-[#080B12] text-[#F8FAFC] overflow-hidden z-50 select-none"
      style={{ opacity: 1 - transitionOutP }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(65% 55% at 50% 50%, rgba(59,130,246,0.08) 0%, rgba(8,11,18,0.92) 70%, #080B12 100%)',
        }}
      />

      {/* Road Network + 8 Distinct Routes + Unlit Foggy Hazard + 4 Detailed Trucks */}
      <div
        className="absolute inset-0 flex items-center justify-center will-change-transform"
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
            <radialGradient id="fm-blind-fog" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(30,41,59,0.72)" />
              <stop offset="60%" stopColor="rgba(15,23,42,0.4)" />
              <stop offset="100%" stopColor="rgba(8,11,18,0)" />
            </radialGradient>
            <linearGradient id="fm-scan-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(59,130,246,0)" />
              <stop offset="50%" stopColor="rgba(16,185,129,0.45)" />
              <stop offset="100%" stopColor="rgba(59,130,246,0)" />
            </linearGradient>
          </defs>

          <g opacity="0.14">
            {Array.from({ length: 16 }).map((_, i) => (
              <line key={`v${i}`} x1={i * 80} y1="0" x2={i * 80} y2="720" stroke="#334155" strokeWidth="0.6" />
            ))}
            {Array.from({ length: 10 }).map((_, i) => (
              <line key={`h${i}`} x1="0" y1={i * 80} x2="1280" y2={i * 80} stroke="#334155" strokeWidth="0.6" />
            ))}
          </g>

          {/* 8 Distinct Asphalt Routes */}
          {ROUTES.map((r) => {
            const isSelected = r.selected;
            const isBrokenRoute = isBreakdown && r.id === 'R04';
            const baseOpacity = selectionP > 0 && !isSelected ? 1 - selectionP * 0.68 : 1;
            const activeColor = isBrokenRoute ? '#EF4444' : r.color;

            return (
              <g key={r.id} style={{ opacity: baseOpacity }}>
                <path d={r.d} fill="none" stroke="#111318" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
                <path d={r.d} fill="none" stroke="rgba(245,247,250,0.12)" strokeWidth="23.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d={r.d} fill="none" stroke="#111318" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />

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

                <path
                  ref={(el) => {
                    pathRefs.current[r.id] = el;
                  }}
                  d={r.d}
                  fill="none"
                  stroke={isSelected && selectionP > 0 ? '#F8FAFC' : '#94A3B8'}
                  strokeWidth="1.6"
                  strokeDasharray={r.id === 'R04' ? '7 13' : '10 10'}
                  className={isBrokenRoute ? '' : 'fm-route-flow'}
                  opacity={isSelected && selectionP > 0 ? (r.id === 'R04' ? 0.52 : 0.82) : 0.42}
                />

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

                {isSelected && showTrucks && (
                  <g transform={`translate(${r.hotspotX}, ${r.hotspotY})`}>
                    <circle r="18" fill="none" stroke={r.color} strokeWidth="1.5" opacity="0.55" className="animate-ping" />
                    <circle r="6" fill={r.color} />
                  </g>
                )}
              </g>
            );
          })}

          {/* ACCIDENT-PRONE BLIND CURVE HAZARD (NO warning lights before impact!) */}
          <g transform={`translate(${hazardPos.x}, ${hazardPos.y}) rotate(${hazardPos.angle})`}>
            {/* Previous tire skid marks & cracked excavation patch */}
            <path d="M -56 -5 Q -28 -9 -6 -4" fill="none" stroke="#090b10" strokeWidth="2.8" opacity="0.85" />
            <path d="M -52 5 Q -25 8 -4 5" fill="none" stroke="#090b10" strokeWidth="2.6" opacity="0.8" />
            <ellipse cx="6" cy="2" rx="22" ry="12" fill="#1c1f26" stroke="#0b0d12" strokeWidth="1" opacity="0.92" />
            {/* Cracks & loose gravel rubble */}
            <path d="M -8 -2 L 4 5 L 14 -1 M 2 5 L 7 11" fill="none" stroke="#020617" strokeWidth="1.2" />
            <circle cx="15" cy="7" r="2.2" fill="#475569" />
            <circle cx="20" cy="4" r="1.6" fill="#334155" />
            <circle cx="12" cy="-5" r="2" fill="#475569" />
            {/* Bent roadside guardrail */}
            <path d="M -32 -16 L 8 -16 L 18 -20 L 34 -15" fill="none" stroke="#475569" strokeWidth="2.2" />
            {/* Tilted faded yellow curve warning chevron back in shadow */}
            <polygon points="-38,-22 -28,-22 -33,-30" fill="#713f12" opacity="0.55" transform="rotate(14 -33 -26)" />
            {/* COMPLETELY UNLIT, dark weathered concrete jersey barrier */}
            <rect x="0" y="-11" width="9" height="22" rx="1.5" fill="#334155" stroke="#1e293b" strokeWidth="1.2" />
            <line x1="0" y1="-4" x2="9" y2="-4" stroke="#475569" strokeWidth="1.2" />
            <line x1="0" y1="4" x2="9" y2="4" stroke="#475569" strokeWidth="1.2" />
            {/* Dead / knocked-over unpowered warning lamp on ground */}
            <rect x="-7" y="9" width="5" height="3" rx="0.8" fill="#1e293b" transform="rotate(28 -5 10)" />
            {/* Low-lying drifting blind-curve fog shrouding the unlit barrier */}
            <ellipse
              cx="-4"
              cy="0"
              rx="64"
              ry="38"
              fill="url(#fm-blind-fog)"
              opacity={t < 13.4 ? 0.85 : 0.45}
            />
          </g>

          {scanActive && (
            <rect
              x={rangeProgress(t, 4.4, 8.2) * 1400 - 120}
              y="0"
              width="120"
              height="720"
              fill="url(#fm-scan-grad)"
              opacity="0.55"
            />
          )}

          {showTrucks &&
            SELECTED_ROUTES.map((r) => {
              const id = r.truckId || 'T1';
              const pose = poses[id] || DEFAULT_POSES[id];
              const disrupted = isBreakdown && id === 'T2';
              const braking = isBraking && id === 'T2';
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
                  braking={braking}
                  jitter={id === 'T2' ? t2Jitter : 0}
                  scale={disrupted ? 1.18 : 1}
                />
              );
            })}
        </svg>
      </div>

      {/* Backlit Volumetric Canvas Smoke */}
      <SmokeCanvas timeRef={timeRef} originNormRef={originNormRef} />

      {/* 3D Brand Reveal: "Don't wanna get wrecked?" -> FLEETMIND AI -> "Get started" */}
      <FleetMindBrandReveal t={t} onStart={handleSkip} />

      {/* Minimal Top-Center Scene Headline */}
      {hudTitle && t < 17.8 && (
        <div
          key={hudTitle}
          className="pointer-events-none fixed inset-x-0 top-16 sm:top-12 z-30 flex flex-col items-center px-4 text-center animate-view"
        >
          <div
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-black tracking-[0.22em] border backdrop-blur-md shadow-xl ${
              hudTone === 'red'
                ? 'bg-red-950/80 border-red-500/65 text-red-200'
                : hudTone === 'blue'
                ? 'bg-blue-950/75 border-blue-400/50 text-blue-100'
                : 'bg-[#080B12]/75 border-white/20 text-slate-100'
            }`}
          >
            {hudTone === 'red' && <AlertTriangle className="w-3.5 h-3.5 text-red-400 animate-pulse" />}
            {hudTitle}
          </div>
          {hudSub && (
            <div className={`mt-2 text-[10px] sm:text-xs font-bold tracking-[0.22em] ${hudTone === 'red' ? 'text-red-300' : 'text-emerald-300'}`}>
              {hudSub}
            </div>
          )}
        </div>
      )}

      {/* Unified TOP-RIGHT Controls: Sound • Replay • Skip to Login */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-wrap items-center justify-end gap-2 max-w-[94vw]">
        <button
          type="button"
          onClick={toggleSound}
          aria-label={muted ? 'Turn sound on' : 'Mute sound'}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap border backdrop-blur-md shadow-xl transition ${
            muted
              ? 'bg-black/70 hover:bg-black/90 text-amber-300 border-amber-300/45'
              : 'bg-emerald-500/25 hover:bg-emerald-500/35 text-emerald-200 border-emerald-400/60'
          }`}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>{muted ? 'Sound On' : 'Sound'}</span>
        </button>

        <button
          type="button"
          onClick={handleReplay}
          aria-label="Replay intro"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap bg-black/70 hover:bg-black/90 text-white border border-white/25 backdrop-blur-md shadow-xl transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay</span>
        </button>

        <button
          type="button"
          onClick={handleSkip}
          className="fm-btn-shimmer inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-black whitespace-nowrap bg-emerald-500 hover:bg-emerald-400 text-[#041d11] shadow-[0_0_20px_rgba(16,185,129,0.55)] transition"
        >
          <span>Skip to Login</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Hairline Progress Bar at very bottom */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-[3px] bg-white/10 z-[9998]">
        <div
          className="h-full bg-gradient-to-r from-blue-500 via-emerald-400 to-amber-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
