import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { FleetMindIntro } from './intro/FleetMindIntro';

interface OpeningStoryProps {
  onEnter: () => void;
}

/**
 * Two-stage opening experience before Login / Sign Up:
 * 1) Real-world watermark-free intro video (/fleetmind-intro.mp4) with sound ON by default
 *    (falls back gracefully to muted if browser blocks autoplay until first tap).
 * 2) Clicking Next launches the 32s procedural cinematic FleetMindIntro (accident-prone
 *    unlit foggy curve -> headlight sweep -> breakdown & backlit smoke -> brand reveal).
 * All controls (Sound, Replay, Next, Skip to Login) sit cleanly at the TOP-RIGHT.
 */
export const OpeningStory: React.FC<OpeningStoryProps> = ({ onEnter }) => {
  const [stage, setStage] = useState<'video' | 'cinematic'>('video');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (stage !== 'video') return;
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.play().catch(() => {
      // Browser autoplay policy blocked unmuted play -> fallback to muted until tap
      v.muted = true;
      setMuted(true);
      v.play().catch(() => {});
    });
  }, [stage]);

  if (stage === 'cinematic') {
    return <FleetMindIntro onComplete={onEnter} initialMuted={false} />;
  }

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    const next = !muted;
    v.muted = next;
    setMuted(next);
    if (!next) v.play().catch(() => {});
  };

  const replay = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
  };

  return (
    <div className="fixed inset-0 w-screen h-[100dvh] bg-black overflow-hidden z-50">
      <video
        ref={videoRef}
        src="/fleetmind-intro.mp4"
        autoPlay
        muted={muted}
        loop
        playsInline
        preload="auto"
        className="w-full h-full object-cover"
      />

      {/* Top-right sleek unified control bar: Sound • Replay • Next • Skip to Login */}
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
          onClick={replay}
          aria-label="Replay intro video"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap bg-black/70 hover:bg-black/90 text-white border border-white/25 backdrop-blur-md shadow-xl transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay</span>
        </button>

        <button
          type="button"
          onClick={() => setStage('cinematic')}
          className="fm-btn-shimmer inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-black whitespace-nowrap bg-emerald-500 hover:bg-emerald-400 text-[#041d11] shadow-[0_0_20px_rgba(16,185,129,0.55)] transition"
        >
          <span>Next</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onEnter}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap bg-black/70 hover:bg-black/90 text-slate-200 border border-white/20 backdrop-blur-md shadow-xl transition"
        >
          <span>Skip to Login</span>
        </button>
      </div>
    </div>
  );
};
