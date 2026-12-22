import React, { useEffect, useRef } from 'react';
import { clamp01 } from './introData';

interface SmokeCanvasProps {
  timeRef: React.MutableRefObject<number>;
  originNormRef: React.MutableRefObject<{ x: number; y: number }>;
}

interface Puff {
  angle: number;
  speed: number;
  radiusBase: number;
  growth: number;
  driftPhase: number;
  tone: number; // grey tone 18..56
  delay: number;
}

const PUFF_COUNT = 88;

/**
 * Procedural multi-layer volumetric smoke Canvas renderer.
 * Emerges directly from TRUCK 02's stopped coordinates (17-22s),
 * fills 100% of the viewport, then parts radially outward behind
 * the emerging FLEETMIND AI brand (22-29s).
 */
export const SmokeCanvas: React.FC<SmokeCanvasProps> = ({ timeRef, originNormRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const puffsRef = useRef<Puff[]>([]);

  useEffect(() => {
    // Deterministic seeded smoke field so every replay looks cinematic
    const arr: Puff[] = [];
    for (let i = 0; i < PUFF_COUNT; i++) {
      const s = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s - Math.floor(s);
      const r2 = (Math.sin(i * 78.233) * 19341.123) % 1;
      const r3 = Math.abs(r2);
      arr.push({
        angle: (i / PUFF_COUNT) * Math.PI * 2 + (r1 - 0.5) * 0.4,
        speed: 0.35 + r3 * 1.15,
        radiusBase: 70 + r1 * 120,
        growth: 190 + r3 * 220,
        driftPhase: i * 0.7,
        tone: 18 + Math.floor(r1 * 42),
        delay: (i % 16) * 0.045,
      });
    }
    puffsRef.current = arr;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const t = timeRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      if (t >= 16.4 && t <= 30.2) {
        const ox = originNormRef.current.x * w;
        const oy = originNormRef.current.y * h;
        const maxDiag = Math.hypot(w, h);

        // 0 -> 1 over 16.5s..21.8s (engulfs whole screen)
        const fillP = clamp01((t - 16.5) / 4.8);
        // 0 -> 1 over 22.2s..27.5s (parts radially outward around brand)
        const partP = clamp01((t - 22.2) / 5.2);
        // Fade remaining outer haze over 26.8s..30.0s
        const fadeOut = 1 - clamp01((t - 26.8) / 3.0);

        // Soft global dark veil so 100% of screen edges are covered by t=21.8s
        const veilAlpha = Math.pow(fillP, 1.35) * (1 - partP * 0.45) * fadeOut;
        if (veilAlpha > 0.01) {
          ctx.fillStyle = `rgba(8, 11, 18, ${veilAlpha * 0.92})`;
          ctx.fillRect(0, 0, w, h);
        }

        // Draw layered volumetric smoke puffs
        for (let i = 0; i < puffsRef.current.length; i++) {
          const p = puffsRef.current[i];
          const localFill = clamp01((fillP - p.delay * 0.65) / 0.72);
          if (localFill <= 0) continue;

          const baseDist = localFill * p.speed * maxDiag * 0.58;
          const partDist = partP * maxDiag * (0.28 + (i % 5) * 0.06);
          const cx =
            (1 - partP) * ox +
            partP * (w * 0.5) +
            Math.cos(p.angle + Math.sin(t * 0.5 + p.driftPhase) * 0.14) * (baseDist + partDist);
          const cy =
            (1 - partP) * oy +
            partP * (h * 0.5) +
            Math.sin(p.angle + Math.cos(t * 0.45 + p.driftPhase) * 0.14) * (baseDist + partDist);

          const rad = (p.radiusBase + localFill * p.growth) * (0.75 + partP * 0.35);
          const alpha = localFill * (0.34 - partP * 0.14) * fadeOut;
          if (alpha <= 0.01) continue;

          const grad = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad);
          // Subtle inner blue-slate glow during brand emergence
          const innerBlue = partP > 0 && partP < 0.85 ? 20 : 0;
          grad.addColorStop(0, `rgba(${p.tone + 18}, ${p.tone + 22}, ${p.tone + 30 + innerBlue}, ${alpha})`);
          grad.addColorStop(0.55, `rgba(${p.tone}, ${p.tone + 3}, ${p.tone + 9}, ${alpha * 0.6})`);
          grad.addColorStop(1, 'rgba(8, 11, 18, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [timeRef, originNormRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 w-full h-full z-20"
      aria-hidden="true"
    />
  );
};
