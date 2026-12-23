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
  tone: number;
  delay: number;
}

const PUFF_COUNT = 96;

/**
 * Full-screen volumetric Canvas smoke transition:
 * Emerges directly from TRUCK 02's stopped coordinates (16.4-22s),
 * backlit by the wrecked truck's OWN pulsing amber hazard lights,
 * fills 100% of the screen, then parts radially around the emerging brand.
 */
export const SmokeCanvas: React.FC<SmokeCanvasProps> = ({ timeRef, originNormRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const puffsRef = useRef<Puff[]>([]);

  useEffect(() => {
    const arr: Puff[] = [];
    for (let i = 0; i < PUFF_COUNT; i++) {
      const s = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s - Math.floor(s);
      const r2 = Math.abs((Math.sin(i * 78.233) * 19341.123) % 1);
      arr.push({
        angle: (i / PUFF_COUNT) * Math.PI * 2 + (r1 - 0.5) * 0.42,
        speed: 0.34 + r2 * 1.18,
        radiusBase: 76 + r1 * 128,
        growth: 200 + r2 * 230,
        driftPhase: i * 0.72,
        tone: 16 + Math.floor(r1 * 40),
        delay: (i % 16) * 0.042,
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

      if (t >= 15.8 && t <= 30.2) {
        const ox = originNormRef.current.x * w;
        const oy = originNormRef.current.y * h;
        const maxDiag = Math.hypot(w, h);

        const fillP = clamp01((t - 16.0) / 5.1);
        const partP = clamp01((t - 22.0) / 5.2);
        const fadeOut = 1 - clamp01((t - 26.8) / 3.0);

        // Post-impact amber hazard pulse backlighting the dense smoke!
        const hazardPulse = 0.5 + 0.5 * Math.sin(t * 7.5);
        const veilAlpha = Math.pow(fillP, 1.3) * (1 - partP * 0.42) * fadeOut;

        if (veilAlpha > 0.01) {
          ctx.fillStyle = `rgba(8, 11, 18, ${veilAlpha * 0.94})`;
          ctx.fillRect(0, 0, w, h);
        }

        // Amber hazard backlight glow inside the smoke core
        if (fillP > 0.05 && partP < 0.7) {
          const glowAlpha = fillP * (1 - partP / 0.7) * (0.18 + hazardPulse * 0.2);
          const hg = ctx.createRadialGradient(ox, oy, 10, ox, oy, maxDiag * 0.45);
          hg.addColorStop(0, `rgba(245, 158, 11, ${glowAlpha})`);
          hg.addColorStop(0.5, `rgba(239, 68, 68, ${glowAlpha * 0.45})`);
          hg.addColorStop(1, 'rgba(8, 11, 18, 0)');
          ctx.fillStyle = hg;
          ctx.fillRect(0, 0, w, h);
        }

        for (let i = 0; i < puffsRef.current.length; i++) {
          const p = puffsRef.current[i];
          const localFill = clamp01((fillP - p.delay * 0.6) / 0.7);
          if (localFill <= 0) continue;

          const baseDist = localFill * p.speed * maxDiag * 0.6;
          const partDist = partP * maxDiag * (0.28 + (i % 5) * 0.06);
          const cx =
            (1 - partP) * ox +
            partP * (w * 0.5) +
            Math.cos(p.angle + Math.sin(t * 0.5 + p.driftPhase) * 0.14) * (baseDist + partDist);
          const cy =
            (1 - partP) * oy +
            partP * (h * 0.5) +
            Math.sin(p.angle + Math.cos(t * 0.45 + p.driftPhase) * 0.14) * (baseDist + partDist);

          const rad = (p.radiusBase + localFill * p.growth) * (0.78 + partP * 0.35);
          const alpha = localFill * (0.36 - partP * 0.14) * fadeOut;
          if (alpha <= 0.01) continue;

          const grad = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad);
          const warmBack = partP < 0.55 ? Math.round(hazardPulse * 28) : 0;
          grad.addColorStop(0, `rgba(${p.tone + 20 + warmBack}, ${p.tone + 20 + Math.round(warmBack * 0.45)}, ${p.tone + 26}, ${alpha})`);
          grad.addColorStop(0.55, `rgba(${p.tone}, ${p.tone + 2}, ${p.tone + 8}, ${alpha * 0.62})`);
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
